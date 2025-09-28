from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
from typing import List, Optional
from math import fsum

app = FastAPI()

class Tx(BaseModel):
    date: Optional[str] = None
    type: Optional[str] = None
    amountTRY: Optional[float] = 0.0

class ForecastRequest(BaseModel):
    transactions: List[Tx]

class Point(BaseModel):
    date: str
    value: float

class ForecastResponse(BaseModel):
    ok: bool
    points: List[Point]

@app.post('/forecast', response_model=ForecastResponse)
def forecast(req: ForecastRequest):
    expenses = [t.amountTRY or 0.0 for t in req.transactions if (t.type == 'Gider')]
    if not expenses:
        return { 'ok': True, 'points': [] }
    last30 = expenses[-30:]
    avg = fsum(last30) / len(last30)
    from datetime import datetime, timedelta
    points = []
    for i in range(1, 31):
        d = datetime.utcnow().date() + timedelta(days=i)
        points.append({ 'date': d.isoformat(), 'value': avg })
    return { 'ok': True, 'points': points }

# Kategori bazlı gelecek ay gider tahmini (basit ortalama)
class CatPoint(BaseModel):
    category: str
    amount: float

class CatForecastResponse(BaseModel):
    ok: bool
    items: List[CatPoint]

@app.post('/forecast_by_category', response_model=CatForecastResponse)
def forecast_by_category(req: ForecastRequest):
    by_month_cat = {}
    for t in req.transactions:
        if (t.type != 'Gider'):
            continue
        # expecting additional fields, keep robust
        # here we cannot access category on Tx; use getattr pattern
        cat = getattr(t, 'category', None) or 'Diğer'
        date = getattr(t, 'date', '') or ''
        ym = date[:7]
        if not ym:
            continue
        by_month_cat.setdefault(ym, {})
        by_month_cat[ym][cat] = by_month_cat[ym].get(cat, 0.0) + (t.amountTRY or 0.0)

    months = sorted(by_month_cat.keys())
    last3 = months[-3:]
    sums = {}
    counts = {}
    for ym in last3:
        for cat, val in by_month_cat.get(ym, {}).items():
            sums[cat] = sums.get(cat, 0.0) + float(val)
            counts[cat] = counts.get(cat, 0) + 1
    items = []
    for cat, s in sums.items():
        c = counts.get(cat, 1)
        items.append({ 'category': cat, 'amount': s / c })
    items.sort(key=lambda x: x['amount'], reverse=True)
    return { 'ok': True, 'items': items[:12] }

# Basit model dosyası yükleme ve predict (placeholder)
MODEL_PATH = 'model.bin'

@app.post('/train')
def train(req: ForecastRequest):
    # Placeholder: Ortalama değeri "model" gibi kaydediyoruz
    expenses = [t.amountTRY or 0.0 for t in req.transactions if (t.type == 'Gider')]
    import pickle
    avg = (sum(expenses) / len(expenses)) if expenses else 0.0
    with open(MODEL_PATH, 'wb') as f:
        pickle.dump({ 'avg': avg }, f)
    return { 'ok': True }

@app.post('/predict')
def predict():
    import pickle
    from datetime import datetime, timedelta
    try:
        with open(MODEL_PATH, 'rb') as f:
            m = pickle.load(f)
    except Exception:
        m = { 'avg': 0.0 }
    points = []
    for i in range(1, 31):
        d = datetime.utcnow().date() + timedelta(days=i)
        points.append({ 'date': d.isoformat(), 'value': float(m.get('avg', 0.0)) })
    return { 'ok': True, 'points': points }


