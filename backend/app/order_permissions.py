def can_cancel_orders(user):
    if user.get('role') == 'owner':
        return True
    if user.get('staff_role') == 'production':
        return False
    permissions = user.get('access_permissions') or {}
    if 'posCancelOrders' in permissions:
        return permissions['posCancelOrders'] is True
    return user.get('staff_role') in {'branch_manager', 'hall_admin'}
