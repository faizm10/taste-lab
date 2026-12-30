# Taste Lab

Pick your favorite designs. See how well Taste Lab predicts your next choice.

https://github.com/user-attachments/assets/76a4143e-0c29-4f7a-8cab-c53f001a36b1

The page at the end was made from `TASTE.md`, a short brief and supplied artwork. Waiting time is shortened.

**[Play it now](https://playtastelab.vercel.app)**. It runs in your browser, with no account or API key.

1. **Pick** your favorite in 12 pairs of prints, websites, cans, records, tickets and magazines.
2. **Test** the predictions. A small local model locks its guesses on four pairs you haven’t seen.
3. **Export** your taste. Hand `TASTE.md` to a coding agent and start a new project in your style.

Your picks stay on your device. The hosted site counts feature use, never which designs you choose. You can turn that off under **Options**.

## Run it locally

You need Node 22.13 or later.

```sh
git clone https://github.com/faizm10/taste-lab.git
cd taste-lab
npm ci
npm run dev
```

Open http://127.0.0.1:3000.

## Learn more

[Guide](docs/guide.md) · [How the model works](docs/architecture.md) · [Hosting and analytics](docs/hosting.md) · [Design notes](DESIGN.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

[MIT license](LICENSE) · [Notices](NOTICE.md)
