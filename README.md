# Watcher Team // Command Center

مركز قيادة استراتيجي (Dashboard) بروح Minimalist Futuristic، يربط بين PostgreSQL وn8n في نقطة تواصل واحدة لأرشيف الذاكرة الطويلة للحملة.

## Architecture

```
web/   React + Vite (Dark Minimalist Futuristic UI)  ──►  vite proxy
                                                                 │
server/ Node/Express  ◄──── http + WebSocket ────  web/          │
   ├─ /api/*        بيانات حية من PostgreSQL (مزاج عام، تقارير)   │
   ├─ /api/chat     إرسال أمر ← POST إلى Webhook n8n             │
   ├─ /api/hooks/inbound   استقبال رد n8n → WS للواجهة  ◄── n8n
   ├─ /api/hooks/alerts    استقبال تنبيهات n8n → WS للواجهة ◄── n8n
   └─ /ws           WebSocket بث أرشيف/ردود/تنبيهات لحظياً
```

## Run (Dev)

```bash
npm run setup
npm run dev        # server :4000 · web :5173
```

الإنتاج: `npm run build` ثم `npm start` (الخادم يخدم الواجهة من `web/dist`).

## 1) إعداد PostgreSQL

1. أنشئ قاعدة بيانات: `createdb watcher`
2. وفّر الجداول: `psql -U <user> -d watcher -f server/sql/init.sql` (يُدرج seed تجريبي للرسوم)
3. انسخ الإعدادات: `copy server\.env.example server\.env` وعبّئ:
   - `PGHOST / PGPORT / PGUSER / PGPASSWORD / PGDATABASE`
   - أسماء الجداول إن اختلفت (`DBTABLE_*`).

## 2) إعداد n8n — Webhook للتحاور وآلية الرد

1. في n8n أنشئ Workflow بمنفّذ **Webhook node** (POST) مع:
   - **HTTP Method**: POST
   - احفظ الـ URL الناتج وضعه في `N8N_WEBHOOK_URL` (مثال: `https://…/webhook/watcher-command`).
   - اربط `N8N_AUTH_TOKEN` بنفس السر المرسل في `X-Watcher-Key` إن أردت مصادقة.
2. Payload الوارد من التطبيق:
   ```json
   {
     "refId": "uuid",
     "message": "أمر المستخدم",
     "channel": "command-center",
     "postbackUrl": "https://your-server.example.com/api/hooks/inbound",
     "agent": "Watcher Team"
   }
   ```
3. **الرد (async):** بعد المعالجة أرسل **HTTP Request node** إلى قيمة `postbackUrl` مع:
   ```json
   { "refId": "نفس uuid", "reply": "استجابة Watcher Team", "meta": {} }
   ```
   → تظهر الاستجابة فوراً في واجهة Command Hub وتُؤرشف في `command_log`.
4. (اختياري) رد متزامن: قم بفعل **Respond to Webhook** بنفس `{ refId, reply }`.

> ملاحظة: `N8N_POSTBACK_URL` يجب أن يكون أساس عام (HTTPS) يمكن لـ n8n الوصول إليه
> (استخدم ngrok/tunnel إن كان الخادم محلياً).

## 3) إعداد n8n — دفع التنبيهات (Alerts)

في أي Workflow أرسل **HTTP Request node** إلى:
`https://<YOUR-SERVER>/api/hooks/alerts`
مع Body:
```json
{
  "level": "info | warn | crit | ok",
  "title": "عنوان التنبيه",
  "body": "تفاصيل …",
  "payload": {}
}
```
→ يظهر التنبيه فورياً في وحدة Watchtower Alerts ويُخزن في جدول `alerts`.

التوثيق الإضافي: أرسل `{ "webhook": "up" | "down" }` إلى `/api/hooks/status` لتحديث حالة مؤشر الاتصال.

## Security

- `N8N_HOOK_TOKEN`: إن ضُبط فكل مسارات `/api/hooks/*` تتطلب header `x-watcher-hook` مساوياً له.
- لا تشارك `server/.env` أبداً (في `.gitignore`).

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/status` | حالة DB وWebhook واتصال WS |
| POST | `/api/webhook/ping` | اختبار وصول n8n |
| GET | `/api/mood?days=30` | سلسلة المزاج العام |
| GET | `/api/reports?limit=20` | التقارير اليومية |
| GET | `/api/forecast` | نقاط التنبؤ (Vector-Store أو انحدار) |
| GET | `/api/forecast/summary` | ملخص الاتجاه |
| GET | `/api/log` · `/api/alerts` | أرشيف المحادثة والتنبيهات |
| POST | `/api/chat` | إرسال أمر إلى Webhook |
| POST | `/api/hooks/inbound` | استقبال رد n8n |
| POST | `/api/hooks/alerts` | استقبال تنبيه n8n |
| POST | `/api/hooks/status` | تحديث حالة Webhook |"# watchercenter" 
