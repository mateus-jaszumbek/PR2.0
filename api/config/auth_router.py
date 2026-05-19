from django.contrib.auth import get_user_model
from rest_framework.routers import DefaultRouter

from portalderepasse.users.api.views import CustomUserViewSet
from portalderepasse.users.api.views import GroupViewSet

router = DefaultRouter()

router.register("users", CustomUserViewSet)
router.register("groups", GroupViewSet)

User = get_user_model()

urlpatterns = router.urls
