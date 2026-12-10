# tklbday

A pixel-art cassette player birthday card. Static site, hosted on GitHub Pages.

The audio and the letter are encrypted (AES-256-GCM, key derived from the password with PBKDF2).
Only the encrypted files in `assets/vault/` are committed. The password and the original files never
go into the repo.

## Updating the songs or the letter

1. Put the real files in `private/` (this folder is git-ignored):
   - `private/sideA.mp3`: "A playlist for you"
   - `private/sideB.mp3`: "Times I thought of you"
   - `private/letter.txt`: the letter (plain text; line breaks are kept)

   Delete the placeholder `sideA.wav` / `sideB.wav` so the MP3s are picked up.
2. Encrypt (it asks for the password twice):

   ```bash
   node tools/encrypt.mjs
   ```

3. Commit and push:

   ```bash
   git add assets/vault && git commit -m "Update tape" && git push
   ```

Pages redeploys in about a minute.

## Testing locally

```bash
python3 -m http.server 8321
```

Then open http://localhost:8321 (decryption needs `localhost` or HTTPS).
