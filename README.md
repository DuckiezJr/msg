# Termux setup

Run the messenger server on an Android phone. Copy one block at a time into Termux and press Enter.

## 1. Install Termux

Install Termux from F-Droid (https://f-droid.org/packages/com.termux/), not Google Play. In your phone's settings, set Termux's battery use to **Unrestricted**.

## 2. Install the tools

```bash
pkg update && pkg upgrade -y
pkg install -y nodejs-lts git cloudflared
```

If it asks about a configuration file, press Enter.

## 3. Download the website

Replace `YOUR_NAME/YOUR_REPO` with your repository. This assumes it is public.

```bash
git clone https://github.com/YOUR_NAME/YOUR_REPO.git ~/messenger
cd ~/messenger
npm install
```

## 4. Test the server

```bash
npm start
```

Open `http://localhost:3000` in the phone's browser. To stop the server, press **Ctrl** then **C**.

## 5. Put it online

### Option A: temporary address (quick test, no domain)

Start the server:

```bash
cd ~/messenger && npm start
```

Swipe from the left edge, tap **New session**, then run:

```bash
cloudflared tunnel --url http://localhost:3000
```

It prints an address ending in `trycloudflare.com`. The address changes every time.

### Option B: permanent address (needs your own domain on Cloudflare)

Log in, then open the link it prints and pick your domain:

```bash
cloudflared tunnel login
```

Create the tunnel. Replace `chat.yourdomain.com` with your address.

```bash
cloudflared tunnel create messenger
cloudflared tunnel route dns messenger chat.yourdomain.com
```

## 6. Connect the GitHub page

On GitHub, edit `config.js`. Use your address with `wss://` in front, then commit.

```js
const SERVER_URL = 'wss://chat.yourdomain.com';
```

## 7. One command to start everything (Option B)

```bash
cat > ~/start.sh <<'END'
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
cd ~/messenger
cloudflared tunnel run --url http://localhost:3000 messenger > ~/tunnel.log 2>&1 &
while true; do
  node server.js >> ~/server.log 2>&1
  sleep 3
done
END
chmod +x ~/start.sh
```

From now on, start with:

```bash
~/start.sh
```

The screen stays blank while it runs. Leave that session open.

## Updating the website files

Stop the server, then:

```bash
cd ~/messenger && git pull && npm install
~/start.sh
```

To stop the tunnel too, run `pkill cloudflared`.

## Back up your accounts

The username list is in `~/messenger/data/accounts.json`. It is not on GitHub. Keep a copy somewhere safe.
