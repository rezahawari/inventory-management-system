from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import qrcode
import io
import base64
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from fastapi.responses import StreamingResponse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str = "staff"  # admin or staff
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str = "staff"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class Item(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nama_barang: str
    kode_barang: str
    tahun_anggaran: int
    no_aset: str
    kelompok_barang: str
    merk: str
    type: str
    tanggal_perolehan: str  # ISO date string
    harga: float
    ruang: str
    kondisi_barang: str
    pemegang_barang: str
    foto_barang: Optional[str] = None
    barcode_value: str = ""  # QR code data
    barcode_image: str = ""  # Base64 image
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ItemCreate(BaseModel):
    nama_barang: str
    kode_barang: str
    tahun_anggaran: int
    no_aset: str
    kelompok_barang: str
    merk: str
    type: str
    tanggal_perolehan: str
    harga: float
    ruang: str
    kondisi_barang: str
    pemegang_barang: str
    foto_barang: Optional[str] = None

class ItemUpdate(BaseModel):
    nama_barang: Optional[str] = None
    kode_barang: Optional[str] = None
    tahun_anggaran: Optional[int] = None
    no_aset: Optional[str] = None
    kelompok_barang: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    tanggal_perolehan: Optional[str] = None
    harga: Optional[float] = None
    ruang: Optional[str] = None
    kondisi_barang: Optional[str] = None
    pemegang_barang: Optional[str] = None
    foto_barang: Optional[str] = None

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def generate_qr_code(data: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    return f"data:image/png;base64,{img_str}"

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed_pw = hash_password(user_data.password)
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_doc = user.model_dump()
    user_doc['password_hash'] = hashed_pw
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    # Create token
    access_token = create_access_token({"sub": user.id, "email": user.email})
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_obj = User(**user)
    access_token = create_access_token({"sub": user_obj.id, "email": user_obj.email})
    
    return TokenResponse(access_token=access_token, user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# User Management (Admin only)
@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [User(**u) for u in users]

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, update_data: dict, current_user: User = Depends(get_admin_user)):
    # Remove sensitive fields
    update_data.pop('password', None)
    update_data.pop('password_hash', None)
    update_data.pop('id', None)
    
    result = await db.users.find_one_and_update(
        {"id": user_id},
        {"$set": update_data},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**result)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_admin_user)):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User deleted successfully"}

# Items Routes
@api_router.get("/items", response_model=List[Item])
async def get_items(current_user: User = Depends(get_current_user)):
    items = await db.items.find({}, {"_id": 0}).to_list(1000)
    return [Item(**item) for item in items]

@api_router.get("/items/{item_id}", response_model=Item)
async def get_item(item_id: str, current_user: User = Depends(get_current_user)):
    item = await db.items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return Item(**item)

@api_router.post("/items", response_model=Item)
async def create_item(item_data: ItemCreate, current_user: User = Depends(get_admin_user)):
    # Generate QR code
    qr_data = f"{item_data.kode_barang}-{item_data.no_aset}"
    qr_image = generate_qr_code(qr_data)
    
    item = Item(
        **item_data.model_dump(),
        barcode_value=qr_data,
        barcode_image=qr_image
    )
    
    item_doc = item.model_dump()
    item_doc['created_at'] = item_doc['created_at'].isoformat()
    item_doc['updated_at'] = item_doc['updated_at'].isoformat()
    
    await db.items.insert_one(item_doc)
    return item

@api_router.put("/items/{item_id}", response_model=Item)
async def update_item(item_id: str, update_data: ItemUpdate, current_user: User = Depends(get_admin_user)):
    existing_item = await db.items.find_one({"id": item_id}, {"_id": 0})
    if not existing_item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    # Regenerate QR if kode_barang or no_aset changed
    if 'kode_barang' in update_dict or 'no_aset' in update_dict:
        kode = update_dict.get('kode_barang', existing_item['kode_barang'])
        aset = update_dict.get('no_aset', existing_item['no_aset'])
        qr_data = f"{kode}-{aset}"
        update_dict['barcode_value'] = qr_data
        update_dict['barcode_image'] = generate_qr_code(qr_data)
    
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    result = await db.items.find_one_and_update(
        {"id": item_id},
        {"$set": update_dict},
        return_document=True
    )
    
    return Item(**result)

@api_router.delete("/items/{item_id}")
async def delete_item(item_id: str, current_user: User = Depends(get_admin_user)):
    result = await db.items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted successfully"}

@api_router.get("/items/scan/{barcode_value}", response_model=Item)
async def scan_item(barcode_value: str, current_user: User = Depends(get_current_user)):
    item = await db.items.find_one({"barcode_value": barcode_value}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return Item(**item)

@api_router.get("/reports/export")
async def export_report(
    kelompok_barang: Optional[str] = None,
    tahun_anggaran: Optional[int] = None,
    current_user: User = Depends(get_current_user)
):
    # Build query
    query = {}
    if kelompok_barang:
        query['kelompok_barang'] = kelompok_barang
    if tahun_anggaran:
        query['tahun_anggaran'] = tahun_anggaran
    
    items = await db.items.find(query, {"_id": 0}).to_list(1000)
    
    # Create PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=16,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=30,
        alignment=1
    )
    
    # Title
    title = Paragraph("Laporan Inventaris Barang", title_style)
    elements.append(title)
    elements.append(Spacer(1, 0.3*inch))
    
    # Filter info
    if kelompok_barang or tahun_anggaran:
        filter_text = "Filter: "
        if kelompok_barang:
            filter_text += f"Kelompok = {kelompok_barang} "
        if tahun_anggaran:
            filter_text += f"Tahun = {tahun_anggaran}"
        elements.append(Paragraph(filter_text, styles['Normal']))
        elements.append(Spacer(1, 0.2*inch))
    
    # Table
    data = [['No', 'Nama Barang', 'Kode', 'No Aset', 'Kelompok', 'Kondisi', 'Harga']]
    for idx, item in enumerate(items, 1):
        data.append([
            str(idx),
            item['nama_barang'][:20],
            item['kode_barang'],
            item['no_aset'],
            item['kelompok_barang'][:15],
            item['kondisi_barang'],
            f"Rp {item['harga']:,.0f}"
        ])
    
    table = Table(data, colWidths=[0.5*inch, 2*inch, 1*inch, 1*inch, 1.5*inch, 1*inch, 1.5*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5568')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    elements.append(table)
    doc.build(elements)
    
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=laporan_inventaris.pdf"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()