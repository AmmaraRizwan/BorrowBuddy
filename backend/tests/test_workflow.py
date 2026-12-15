"""Run with: pip install pytest; pytest -q (from backend folder)."""
import os
os.environ['DATABASE_URL']='sqlite:///:memory:'
os.environ['SECRET_KEY']='test-only-secret'
from datetime import date,timedelta
import pytest
from app import app,db

@pytest.fixture
def clients():
    app.config.update(TESTING=True)
    with app.app_context():
        db.drop_all();db.create_all()
        yield app.test_client(),app.test_client()
        db.session.remove();db.drop_all()

def test_complete_borrowing_flow(clients):
    lender,borrower=clients
    assert lender.post('/api/auth/register',json={'name':'Lender One','email':'lender@example.edu','password':'password123'}).status_code==201
    created=lender.post('/api/items',json={'title':'Casio calculator','category':'Electronics','description':'Working scientific calculator','condition':'Good'})
    assert created.status_code==201
    item_id=created.json['item']['id']
    assert borrower.post('/api/auth/register',json={'name':'Borrower Two','email':'borrower@example.edu','password':'password123'}).status_code==201
    day=date.today()+timedelta(days=1)
    result=borrower.post('/api/borrows',json={'item_id':item_id,'start_date':day.isoformat(),'due_date':(day+timedelta(days=3)).isoformat()})
    assert result.status_code==201
    loan_id=result.json['borrow']['id']
    assert borrower.patch(f'/api/borrows/{loan_id}',json={'action':'approve'}).status_code==403
    assert lender.patch(f'/api/borrows/{loan_id}',json={'action':'approve'}).status_code==200
    assert lender.get(f'/api/items/{item_id}').json['item']['available'] is False
    assert borrower.patch(f'/api/borrows/{loan_id}',json={'action':'return'}).status_code==200
    assert borrower.post('/api/reviews',json={'borrow_id':loan_id,'rating':5,'comment':'Excellent'}).status_code==201
    assert borrower.post('/api/reviews',json={'borrow_id':loan_id,'rating':5}).status_code==409
    assert borrower.post('/api/reports',json={'item_id':item_id,'reason':'Other','details':'Incorrect listing details'}).status_code==201

def test_permissions_and_validation(clients):
    lender,borrower=clients
    assert lender.post('/api/items',json={}).status_code==401
    assert lender.post('/api/auth/register',json={'name':'A','email':'bad','password':'x'}).status_code==400
    lender.post('/api/auth/register',json={'name':'Owner Name','email':'owner@example.edu','password':'password123'})
    item=lender.post('/api/items',json={'title':'Lab coat','category':'Lab essentials','description':'White lab coat size medium'}).json['item']
    assert lender.post('/api/borrows',json={'item_id':item['id']}).status_code==400
    borrower.post('/api/auth/register',json={'name':'Second User','email':'second@example.edu','password':'password123'})
    assert borrower.delete(f"/api/items/{item['id']}").status_code==403
    assert borrower.get('/api/admin/reports').status_code==403
