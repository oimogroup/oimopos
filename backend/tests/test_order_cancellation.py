from copy import deepcopy
from uuid import uuid4
import pytest
from fastapi import HTTPException
from app import main
from app.workspace import default_state, apply_action, visible_state, WorkspaceError

MANAGER={'id':1,'role':'branch','branch_id':'b1','staff_role':'branch_manager','display_name':'Manager','register_id':10,'shift_id':20}
CASHIER={**MANAGER,'id':2,'staff_role':'cashier','display_name':'Cashier','access_permissions':{'posAccess':True,'posCancelOrders':True,'posRefunds':False}}


def setup():
    state=default_state()
    _,identity=apply_action(state,MANAGER,'pos.order.save',{'items':[{'id':'p-1','quantity':2}],'label':'Guest order'})
    return state,identity


def cancel(state,identity,user=CASHIER,**extra):
    return apply_action(state,user,'pos.order.remove',{'id':identity,'reason':'Guest declined','requestId':str(uuid4()),**extra})


def test_cancellation_moves_snapshot_to_history_without_money_or_stock_changes():
    state,identity=setup();order=deepcopy(state['posState']['openOrders'][0]);stock=deepcopy(state['logisticsState']);finance=deepcopy(state['financeState'])
    cancel(state,identity)
    assert state['posState']['openOrders']==[]
    entry=state['posState']['cancelledOrders'][0]
    assert entry['items']==order['items'] and entry['status']=='cancelled'
    assert entry['cancelReason']=='Guest declined' and entry['cancelledById']==2 and entry['cancelShiftId']==20
    assert state['logisticsState']==stock and state['financeState']==finance and not state['sales']


def test_cashier_without_permission_cannot_cancel_even_via_direct_action():
    state,identity=setup();user={**CASHIER,'access_permissions':{'posAccess':True}}
    with pytest.raises(WorkspaceError) as e:cancel(state,identity,user)
    assert e.value.status_code==403 and state['posState']['openOrders']
    with pytest.raises(HTTPException) as e:main._authorize_staff_action(user,'pos.order.remove')
    assert e.value.status_code==403


def test_retry_is_idempotent_and_changed_payload_or_actor_is_rejected():
    state,identity=setup();request=str(uuid4())
    first=cancel(state,identity,requestId=request)
    assert cancel(state,identity,requestId=request)==first
    assert len(state['posState']['cancelledOrders'])==1
    with pytest.raises(WorkspaceError) as e:cancel(state,identity,requestId=request,reason='Different reason')
    assert e.value.status_code==409
    with pytest.raises(WorkspaceError) as e:cancel(state,identity,{**CASHIER,'id':3},requestId=request)
    assert e.value.status_code==403


@pytest.mark.parametrize('reason',['','ab','x'*501])
def test_reason_required_and_failed_cancellation_keeps_order(reason):
    state,identity=setup()
    with pytest.raises(WorkspaceError):cancel(state,identity,reason=reason)
    assert state['posState']['openOrders'] and not state['posState']['cancelledOrders']


def test_other_branch_order_cannot_be_cancelled_or_seen_in_history():
    state,identity=setup()
    with pytest.raises(WorkspaceError) as e:cancel(state,identity,{**CASHIER,'branch_id':'b2'})
    assert e.value.status_code==404
    cancel(state,identity)
    assert not visible_state(state,{**MANAGER,'branch_id':'b2'})['posState']['cancelledOrders']
    shown=visible_state(state,MANAGER)['posState']['cancelledOrders'][0]
    assert 'requestId' not in shown and 'requestPayload' not in shown


def test_cancelled_order_cannot_be_resaved_and_number_is_not_reused():
    state,identity=setup();number=state['posState']['openOrders'][0]['number'];cancel(state,identity)
    with pytest.raises(WorkspaceError) as e:apply_action(state,MANAGER,'pos.order.save',{'id':identity,'items':[{'id':'p-1','quantity':1}]})
    assert e.value.status_code==409
    apply_action(state,MANAGER,'pos.order.save',{'items':[{'id':'p-1','quantity':1}]})
    assert state['posState']['openOrders'][0]['number']!=number


def test_paid_order_cannot_be_cancelled_as_an_unpaid_order():
    state,identity=setup()
    apply_action(state,MANAGER,'sale.create',{'openOrderId':identity,'paymentMethod':'cash','received':100,'items':[{'id':'p-1','quantity':2}]})
    before=deepcopy(state['sales'])
    with pytest.raises(WorkspaceError):cancel(state,identity)
    assert state['sales']==before and not state['sales'][0].get('refundedAt')


def test_manager_confirmation_policy_is_additional_to_employee_permission():
    state,identity=setup();state['companySettings']={'security':{'deleteOrder':'always'}}
    with pytest.raises(WorkspaceError) as e:cancel(state,identity)
    assert e.value.status_code==403
    cancel(state,identity,MANAGER)
    assert state['posState']['cancelledOrders']


def test_refund_and_cancel_permissions_are_independent():
    main._authorize_staff_action(CASHIER,'pos.order.remove')
    with pytest.raises(HTTPException):main._authorize_staff_action(CASHIER,'sale.refund')
    user={**CASHIER,'access_permissions':{'posAccess':True,'posRefunds':True,'posCancelOrders':False}}
    main._authorize_staff_action(user,'sale.refund')
    with pytest.raises(HTTPException):main._authorize_staff_action(user,'pos.order.remove')


def test_role_defaults_legacy_manager_and_explicit_denial():
    assert main._normalized_permissions('branch_manager',{'posAccess':True})['posCancelOrders']
    assert not main._normalized_permissions('cashier',{'posAccess':True})['posCancelOrders']
    assert not main._normalized_permissions('branch_manager',{'posCancelOrders':False})['posCancelOrders']
    assert not main._normalized_permissions('production',{'posCancelOrders':True})['posCancelOrders']
