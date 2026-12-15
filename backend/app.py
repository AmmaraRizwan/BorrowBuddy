import os
from datetime import datetime, date
from functools import wraps
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import or_
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

load_dotenv(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"),
    override=True
)
app = Flask(__name__)
app.config.update(SECRET_KEY=os.getenv('SECRET_KEY','change-this-in-production'), SQLALCHEMY_DATABASE_URI=os.getenv('DATABASE_URL','sqlite:///borrowbuddy.db'), SQLALCHEMY_TRACK_MODIFICATIONS=False, SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='NONE', SESSION_COOKIE_SECURE=os.getenv('COOKIE_SECURE','false').lower()=='true')
CORS(app, origins=[os.getenv('FRONTEND_URL','http://localhost:5173')], supports_credentials=True)
if app.config["SQLALCHEMY_DATABASE_URI"].startswith("mysql"):
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        "connect_args": {
            "ssl_ca": os.path.join(
                os.path.dirname(__file__),
                "certs",
                "ca.pem"
            ),
            "ssl_verify_cert": True,
            "ssl_verify_identity": True
        }
    }
db = SQLAlchemy(app)

class User(db.Model):
    id=db.Column(db.Integer,primary_key=True)
    name=db.Column(db.String(100),nullable=False)
    email=db.Column(db.String(180),unique=True,nullable=False,index=True)
    password_hash=db.Column(db.String(255),nullable=False)
    role=db.Column(db.String(20),default='student',nullable=False)
    campus=db.Column(db.String(100),default='Main Campus')
    created_at=db.Column(db.DateTime,default=datetime.utcnow)
    def json(self): return dict(id=self.id,name=self.name,email=self.email,role=self.role,campus=self.campus)

class Item(db.Model):
    id=db.Column(db.Integer,primary_key=True)
    owner_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False)
    title=db.Column(db.String(140),nullable=False)
    description=db.Column(db.Text,nullable=False)
    category=db.Column(db.String(60),nullable=False)
    condition=db.Column(db.String(40),default='Good')
    image_url=db.Column(db.String(600),default='')
    available=db.Column(db.Boolean,default=True)
    hidden=db.Column(db.Boolean,default=False)
    created_at=db.Column(db.DateTime,default=datetime.utcnow)
    owner=db.relationship('User')
    def json(self): return dict(id=self.id,owner_id=self.owner_id,owner=self.owner.name,title=self.title,description=self.description,category=self.category,condition=self.condition,image_url=self.image_url,available=self.available,created_at=self.created_at.isoformat())

class Borrow(db.Model):
    id=db.Column(db.Integer,primary_key=True)
    item_id=db.Column(db.Integer,db.ForeignKey('item.id'),nullable=False)
    borrower_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False)
    start_date=db.Column(db.Date,nullable=False)
    due_date=db.Column(db.Date,nullable=False)
    status=db.Column(db.String(25),default='pending')
    created_at=db.Column(db.DateTime,default=datetime.utcnow)
    item=db.relationship('Item')
    borrower=db.relationship('User')
    def json(self):
        status='overdue' if self.status=='borrowed' and self.due_date<date.today() else self.status
        return dict(id=self.id,item=self.item.json(),borrower=self.borrower.name,borrower_id=self.borrower_id,start_date=self.start_date.isoformat(),due_date=self.due_date.isoformat(),status=status,created_at=self.created_at.isoformat())

class Review(db.Model):
    id=db.Column(db.Integer,primary_key=True)
    borrow_id=db.Column(db.Integer,db.ForeignKey('borrow.id'),unique=True,nullable=False)
    author_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False)
    rating=db.Column(db.Integer,nullable=False)
    comment=db.Column(db.String(500),default='')
    created_at=db.Column(db.DateTime,default=datetime.utcnow)
    author=db.relationship('User')
    def json(self): return dict(id=self.id,borrow_id=self.borrow_id,author=self.author.name,rating=self.rating,comment=self.comment)

class Report(db.Model):
    id=db.Column(db.Integer,primary_key=True)
    reporter_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False)
    item_id=db.Column(db.Integer,db.ForeignKey('item.id'),nullable=False)
    reason=db.Column(db.String(60),nullable=False)
    details=db.Column(db.String(1000),nullable=False)
    status=db.Column(db.String(30),default='open')
    created_at=db.Column(db.DateTime,default=datetime.utcnow)
    item=db.relationship('Item')
    reporter=db.relationship('User')
    def json(self): return dict(id=self.id,item_id=self.item_id,item=self.item.title,reporter=self.reporter.name,reason=self.reason,details=self.details,status=self.status,created_at=self.created_at.isoformat())

def error(message,code=400): return jsonify(error=message),code
def login_required(fn):
    @wraps(fn)
    def inner(*args,**kwargs):
        if not session.get('uid'): return error('Please sign in first',401)
        return fn(*args,**kwargs)
    return inner
def admin_required(fn):
    @wraps(fn)
    @login_required
    def inner(*args,**kwargs):
        if db.session.get(User,session['uid']).role!='admin': return error('Admin access required',403)
        return fn(*args,**kwargs)
    return inner

def payload(): return request.get_json(silent=True) or {}

@app.get('/api/health')
def health(): return jsonify(status='ok')
@app.post('/api/auth/register')
def register():
    d=payload(); name=str(d.get('name','')).strip(); email=str(d.get('email','')).strip().lower(); password=str(d.get('password',''))
    if len(name)<2 or '@' not in email or len(password)<8: return error('Provide a name, valid email, and password of at least 8 characters')
    if User.query.filter_by(email=email).first(): return error('Email already registered',409)
    u=User(name=name,email=email,password_hash=generate_password_hash(password),campus=str(d.get('campus','Main Campus'))[:100]);db.session.add(u);db.session.commit();session.clear();session['uid']=u.id
    return jsonify(user=u.json()),201
@app.post('/api/auth/login')
def login():
    d=payload();u=User.query.filter_by(email=str(d.get('email','')).strip().lower()).first()
    if not u or not check_password_hash(u.password_hash,str(d.get('password',''))):return error('Incorrect email or password',401)
    session.clear();session['uid']=u.id;return jsonify(user=u.json())
@app.post('/api/auth/logout')
def logout(): session.clear();return jsonify(ok=True)
@app.get('/api/auth/me')
def me():
    u=db.session.get(User,session.get('uid')) if session.get('uid') else None
    return jsonify(user=u.json() if u else None)

@app.get('/api/items')
def items():
    q=Item.query.filter_by(hidden=False)
    if request.args.get('q'):
        term='%'+request.args['q'].strip()+'%';q=q.filter(or_(Item.title.ilike(term),Item.description.ilike(term)))
    if request.args.get('category') and request.args['category']!='All':q=q.filter_by(category=request.args['category'])
    if request.args.get('available')=='true':q=q.filter_by(available=True)
    return jsonify(items=[i.json() for i in q.order_by(Item.created_at.desc()).all()])
@app.get('/api/items/<int:item_id>')
def item_detail(item_id):
    i=db.session.get(Item,item_id)
    if not i or i.hidden:return error('Item not found',404)
    reviews=Review.query.join(Borrow,Review.borrow_id==Borrow.id).filter(Borrow.item_id==item_id).all()
    return jsonify(item=i.json(),reviews=[r.json() for r in reviews])
@app.post('/api/items')
@login_required
def add_item():
    d=payload();title=str(d.get('title','')).strip();desc=str(d.get('description','')).strip();cat=str(d.get('category','')).strip()
    if len(title)<3 or len(desc)<10 or not cat:return error('Title, category, and description (10+ characters) required')
    i=Item(owner_id=session['uid'],title=title[:140],description=desc[:2000],category=cat[:60],condition=str(d.get('condition','Good'))[:40],image_url=str(d.get('image_url',''))[:600]);db.session.add(i);db.session.commit();return jsonify(item=i.json()),201
@app.patch('/api/items/<int:item_id>')
@login_required
def update_item(item_id):
    i=db.session.get(Item,item_id)
    if not i:return error('Not found',404)
    if i.owner_id!=session['uid'] and db.session.get(User,session['uid']).role!='admin':return error('Not allowed',403)
    d=payload()
    for key in ('title','description','category','condition','image_url'):
        if key in d:setattr(i,key,str(d[key]).strip())
    if 'available' in d:
        if d['available'] and Borrow.query.filter(Borrow.item_id==i.id,Borrow.status=='borrowed').first():return error('Item is currently borrowed')
        i.available=bool(d['available'])
    db.session.commit();return jsonify(item=i.json())
@app.delete('/api/items/<int:item_id>')
@login_required
def delete_item(item_id):
    i=db.session.get(Item,item_id)
    if not i:return error('Not found',404)
    if i.owner_id!=session['uid'] and db.session.get(User,session['uid']).role!='admin':return error('Not allowed',403)
    i.hidden=True;db.session.commit();return jsonify(ok=True)

@app.post('/api/borrows')
@login_required
def request_borrow():
    d=payload();i=db.session.get(Item,d.get('item_id'))
    if not i or i.hidden:return error('Item not found',404)
    if i.owner_id==session['uid']:return error('You cannot borrow your own item')
    if not i.available:return error('This item is unavailable',409)
    try:start=date.fromisoformat(d.get('start_date',''));due=date.fromisoformat(d.get('due_date',''))
    except (ValueError,TypeError):return error('Valid start and due dates required')
    if start<date.today() or due<start:return error('Choose valid future dates')
    if Borrow.query.filter_by(item_id=i.id,borrower_id=session['uid'],status='pending').first():return error('You already have a pending request for this item',409)
    b=Borrow(item_id=i.id,borrower_id=session['uid'],start_date=start,due_date=due);db.session.add(b);db.session.commit();return jsonify(borrow=b.json()),201
@app.get('/api/borrows')
@login_required
def borrows():
    uid=session['uid'];q=Borrow.query.join(Item).filter(or_(Borrow.borrower_id==uid,Item.owner_id==uid)).order_by(Borrow.created_at.desc()).all()
    return jsonify(borrows=[b.json() for b in q])
@app.patch('/api/borrows/<int:borrow_id>')
@login_required
def borrow_action(borrow_id):
    b=db.session.get(Borrow,borrow_id)
    if not b:return error('Not found',404)
    action=payload().get('action');uid=session['uid'];owner=b.item.owner_id
    if action in ('approve','reject'):
        if uid!=owner or b.status!='pending':return error('Only the lender can decide pending requests',403)
        if action=='approve':
            # Lock item row where supported and enforce one active checkout.
            i=Item.query.filter_by(id=b.item_id).with_for_update().first()
            if not i.available or Borrow.query.filter_by(item_id=i.id,status='borrowed').first():return error('Item already borrowed',409)
            i.available=False;b.status='borrowed'
            for other in Borrow.query.filter_by(item_id=i.id,status='pending').all():
                if other.id!=b.id:other.status='rejected'
        else:b.status='rejected'
    elif action=='return':
        if uid not in (owner,b.borrower_id) or b.status!='borrowed':return error('Only participants can mark an active loan returned',403)
        b.status='returned';b.item.available=True
    elif action=='cancel':
        if uid!=b.borrower_id or b.status!='pending':return error('Only the borrower can cancel a pending request',403)
        b.status='cancelled'
    else:return error('Unknown action')
    db.session.commit();return jsonify(borrow=b.json())
@app.post('/api/reviews')
@login_required
def add_review():
    d=payload();b=db.session.get(Borrow,d.get('borrow_id'))
    if not b or b.borrower_id!=session['uid'] or b.status!='returned':return error('Review a completed borrowing only',403)
    if Review.query.filter_by(borrow_id=b.id).first():return error('Already reviewed',409)
    try:rating=int(d.get('rating',0))
    except (ValueError,TypeError):rating=0
    if rating not in range(1,6):return error('Rating must be 1 to 5')
    r=Review(borrow_id=b.id,author_id=session['uid'],rating=rating,comment=str(d.get('comment',''))[:500]);db.session.add(r);db.session.commit();return jsonify(review=r.json()),201
@app.post('/api/reports')
@login_required
def report():
    d=payload();i=db.session.get(Item,d.get('item_id'));details=str(d.get('details','')).strip()
    if not i or len(details)<10:return error('Select an item and provide at least 10 characters of detail')
    r=Report(item_id=i.id,reporter_id=session['uid'],reason=str(d.get('reason','Other'))[:60],details=details[:1000]);db.session.add(r);db.session.commit();return jsonify(report=r.json()),201
@app.get('/api/admin/reports')
@admin_required
def admin_reports():return jsonify(reports=[r.json() for r in Report.query.order_by(Report.created_at.desc()).all()])
@app.patch('/api/admin/reports/<int:report_id>')
@admin_required
def admin_report_action(report_id):
    r=db.session.get(Report,report_id)
    if not r:return error('Not found',404)
    status=payload().get('status')
    if status not in ('open','reviewing','resolved'):return error('Invalid status')
    r.status=status;db.session.commit();return jsonify(report=r.json())
@app.get('/api/admin/users')
@admin_required
def admin_users():return jsonify(users=[u.json() for u in User.query.all()])
@app.get('/api/admin/items')
@admin_required
def admin_items():return jsonify(items=[i.json() for i in Item.query.order_by(Item.created_at.desc()).all()])
@app.get('/api/debug/database')
def debug_database():
    return jsonify({
        "database": db.engine.url.render_as_string(
            hide_password=True
        ),
        "users": User.query.count(),
        "items": Item.query.count(),
        "latest_item": (
            Item.query.order_by(Item.id.desc()).first().title
            if Item.query.count() > 0
            else None
        )
    })
with app.app_context():
    db.create_all()

    print(
        "CONNECTED DATABASE:",
        db.engine.url.render_as_string(hide_password=True)
    )

    print("TOTAL USERS:", User.query.count())
    print("TOTAL ITEMS:", Item.query.count())

    latest = Item.query.order_by(Item.id.desc()).first()

    if latest:
        print("LATEST ITEM:", latest.id, latest.title)
    else:
        print("LATEST ITEM: None")


if __name__ == "__main__":
    app.run(
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true",
        port=5000
    )