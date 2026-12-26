# guirec license server

Yeh chhota backend hai: key banata hai, ek device se bandhta hai, aur block/unblock kar sakta hai.

## 0. GitHub pe seedhi zip daal do (extract karne ki zaroorat nahi)

1. GitHub pe ek naya **empty** repo banao (koi README/license select mat karo, bilkul khaali).
2. Us repo ke andar "Add file" -> **Upload files** dabao, aur `guirec-license-server.zip`
   file ko (jaisi hai, bina kholе) seedhe wahan daal do, phir **Commit changes**.
3. Repo mein pehle se ek `.github/workflows/extract.yml` file hai (yeh zip ke andar bhi hai) —
   commit hote hi yeh **khud chal jayega**, zip ko khol ke uski files repo ke root mein
   daal dega aur commit kar dega. Thodi der (30-60 sec) baad "Actions" tab mein green tick
   dikhega, aur repo mein normal files (server.js, package.json, waghera) dikhne lagengi.
4. Agar kabhi dobara koi naya zip (update) daalna ho, bas wahi karo — Upload files se zip
   daalo, yeh phir khud khul jayega.

## 1. Render pe deploy karna (free)

1. Upar wala Step 0 kar chuke ho (repo mein ab normal extracted files hain).
2. [render.com](https://render.com) pe login karo -> **New +** -> **Web Service**.
3. Apna GitHub repo select karo.
4. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
5. Neeche **Environment Variables** mein ek add karo:
   - Key: `ADMIN_TOKEN`
   - Value: koi bhi lamba random password (jaise `k8Jd92nLpQ7xRtZ4`) — yeh tumhara admin password hai, kisi ko mat dena.
6. **Create Web Service** dabao. 2-3 minute mein ek URL milega, jaisa:
   `https://guirec-license.onrender.com`

Yeh tumhara server address hai — mod isi pe baat karega.

**Dhyan:** free tier server 15 min inactive rehne par "so" jata hai, agli request pe 20-30 sec mein jaag jata hai.
Itne se buyer ko kuch farq nahi padega (yeh sirf activation ke waqt hota hai).

## 2. Naya buyer: key kaise banao

Terminal / Postman / curl se:

```
curl -X POST https://<tumhara-url>/admin/generate \
  -H "x-admin-token: <tumhara ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"note":"Rahul - order #12"}'
```

Jawab milega: `{"ok":true,"key":"GRC-9F2K-11QZ"}` — yahi key buyer ko bhejo.

## 3. Sab keys dekhna

```
curl https://<tumhara-url>/admin/list -H "x-admin-token: <tumhara ADMIN_TOKEN>"
```

## 4. Kisi key ko block karna

```
curl -X POST https://<tumhara-url>/admin/block \
  -H "x-admin-token: <tumhara ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"key":"GRC-9F2K-11QZ"}'
```

## 5. Local test (apne computer pe chalake dekhna)

```
npm install
ADMIN_TOKEN=test123 npm start
```

Phir `http://localhost:3000` pe upar wale curl commands try kar sakte ho.
