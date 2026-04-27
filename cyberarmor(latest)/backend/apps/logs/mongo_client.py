"""
MongoDB client and raw log ingestion.
Raw HTTP logs → MongoDB (high-volume, schema-flexible)
Indexed copies → Elasticsearch (search & analytics)
Aggregated stats → MySQL (dashboard queries)
"""

import logging
from datetime import datetime
from django.conf import settings
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import ConnectionFailure

logger = logging.getLogger("cyberarmor")
_client = None


def get_mongo_client() -> MongoClient:
    global _client
    if _client is None:
        cfg = settings.MONGODB_SETTINGS
        uri = (
            f"mongodb://{cfg['username']}:{cfg['password']}"
            f"@{cfg['host']}:{cfg['port']}/{cfg['db']}"
            f"?authSource={cfg.get('authentication_source', 'admin')}"
        )
        _client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    return _client


def get_logs_collection():
    client = get_mongo_client()
    db = client[settings.MONGODB_SETTINGS["db"]]
    col = db["raw_logs"]
    # Ensure indexes (idempotent)
    col.create_index([("timestamp", DESCENDING)])
    col.create_index([("node_api_key", ASCENDING)])
    col.create_index([("remote_addr", ASCENDING)])
    col.create_index([("processed", ASCENDING)])
    col.create_index([("status_code", ASCENDING)])
    return col


def ingest_log_entry(log_data: dict, node_api_key: str) -> str:
    """
    Store a single HTTP log entry in MongoDB.
    Returns the inserted document ID.
    """
    col = get_logs_collection()
    doc = {
        "node_api_key": node_api_key,
        "remote_addr": log_data.get("remote_addr", ""),
        "method": log_data.get("method", "GET"),
        "request_uri": log_data.get("request_uri", "/"),
        "status_code": int(log_data.get("status_code", 200)),
        "response_time_ms": float(log_data.get("response_time_ms", 0)),
        "bytes_sent": int(log_data.get("bytes_sent", 0)),
        "user_agent": log_data.get("user_agent", ""),
        "referer": log_data.get("referer", ""),
        "body": str(log_data.get("body", ""))[:2000],  # cap at 2KB
        "headers": log_data.get("headers", {}),
        "query_params": log_data.get("query_params", {}),
        "timestamp": datetime.utcnow(),
        "processed": False,
    }
    result = col.insert_one(doc)
    return str(result.inserted_id)


def ingest_bulk_logs(log_entries: list, node_api_key: str) -> int:
    """Bulk ingest — returns count inserted."""
    col = get_logs_collection()
    now = datetime.utcnow()
    docs = []
    for entry in log_entries:
        docs.append({
            "node_api_key": node_api_key,
            "remote_addr": entry.get("remote_addr", ""),
            "method": entry.get("method", "GET"),
            "request_uri": entry.get("request_uri", "/"),
            "status_code": int(entry.get("status_code", 200)),
            "response_time_ms": float(entry.get("response_time_ms", 0)),
            "bytes_sent": int(entry.get("bytes_sent", 0)),
            "user_agent": entry.get("user_agent", ""),
            "body": str(entry.get("body", ""))[:2000],
            "timestamp": datetime.utcnow(),
            "processed": False,
        })
    if docs:
        result = col.insert_many(docs)
        return len(result.inserted_ids)
    return 0


def query_logs(
    node_api_key: str = None,
    source_ip: str = None,
    status_code: int = None,
    since: datetime = None,
    until: datetime = None,
    limit: int = 100,
    skip: int = 0,
) -> list:
    """Query raw logs with filters."""
    col = get_logs_collection()
    query = {}
    if node_api_key:
        query["node_api_key"] = node_api_key
    if source_ip:
        query["remote_addr"] = source_ip
    if status_code:
        query["status_code"] = status_code
    if since or until:
        query["timestamp"] = {}
        if since:
            query["timestamp"]["$gte"] = since
        if until:
            query["timestamp"]["$lte"] = until

    cursor = col.find(query, {"_id": 1, "remote_addr": 1, "method": 1,
                               "request_uri": 1, "status_code": 1,
                               "response_time_ms": 1, "timestamp": 1,
                               "user_agent": 1})
    cursor = cursor.sort("timestamp", DESCENDING).skip(skip).limit(limit)
    results = []
    for doc in cursor:
        doc["_id"] = str(doc["_id"])
        results.append(doc)
    return results
