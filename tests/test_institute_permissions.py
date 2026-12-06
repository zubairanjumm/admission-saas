from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.modules.institutes.dependencies import require_roles


def test_owner_can_pass_owner_admin_permission():
    membership = SimpleNamespace(role="owner")
    dependency = require_roles("owner", "admin")

    assert dependency(membership) is membership


def test_admin_can_pass_owner_admin_permission():
    membership = SimpleNamespace(role="admin")
    dependency = require_roles("owner", "admin")

    assert dependency(membership) is membership


def test_staff_cannot_pass_owner_admin_permission():
    membership = SimpleNamespace(role="staff")
    dependency = require_roles("owner", "admin")

    with pytest.raises(HTTPException) as error:
        dependency(membership)

    assert error.value.status_code == 403
