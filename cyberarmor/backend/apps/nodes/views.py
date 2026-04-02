import secrets
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from .models import Node, NodeHeartbeat
from .serializers import NodeSerializer, NodeCreateSerializer, NodeHeartbeatSerializer


class NodeListView(generics.ListAPIView):
    serializer_class = NodeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Node.objects.filter(is_active=True)
        if not self.request.user.is_admin:
            qs = qs.filter(owner=self.request.user)
        return qs.order_by("-created_at")


class NodeCreateView(generics.CreateAPIView):
    serializer_class = NodeCreateSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        api_key = secrets.token_hex(32)
        serializer.save(owner=self.request.user, api_key=api_key)


class NodeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = NodeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_admin:
            return Node.objects.all()
        return Node.objects.filter(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        node = self.get_object()
        node.is_active = False
        node.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)
