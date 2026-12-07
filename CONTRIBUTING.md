# Katkı Rehberi

`main` korumalıdır: kimse doğrudan push edemez. Her değişiklik bir branch'te yapılır ve pull request ile gelir.

## Akış

1. İşe başlamadan önce ilgili issue'yu kendine ata.
2. Güncel `main`'den branch aç:
   ```sh
   git switch main && git pull
   git switch -c feat/login-form
   ```
3. Küçük, anlamlı commit'ler at.
4. Push et ve PR aç: `git push -u origin feat/login-form`
5. PR'ın en az **1 başka kişiden** onay alması gerekir. Kendi PR'ını kendin onaylayamazsın.
6. Onaydan sonra merge et ve branch'i sil.

## Branch isimleri

| Önek      | Ne için                          | Örnek               |
| --------- | -------------------------------- | ------------------- |
| `feat/`   | Yeni özellik                     | `feat/login-form`   |
| `fix/`    | Hata düzeltme                    | `fix/socket-reconnect` |
| `docs/`   | Sadece dokümantasyon             | `docs/git-workflow` |

İsim kısa, küçük harf ve tire ile ayrılmış olsun.

## Commit mesajları

- Kısa, tek satır, küçük harf, **emir kipinde** ve İngilizce.
- Sonda nokta yok.

```
add login form            ✅
fix crash on empty lobby  ✅
Added login form.         ❌
update                    ❌
```

## Pull request

- PR şablonunu doldur: ne değişti, nasıl test edilir, ilgili issue.
- Açıklamada ilgili issue'ya bağlantı ver:
  - PR issue'yu bitiriyorsa `Closes #12` yaz; merge olunca issue otomatik kapanır.
  - Issue'nun sadece bir kısmını yapıyorsa ya da sadece ilgiliyse `#12` yaz; issue açık kalır.
- PR'ı küçük tut; bir PR tek bir işi yapsın.
- PR açmadan önce kontrol et:
  ```sh
  pnpm lint
  pnpm format
  pnpm build
  ```
- Review'da istenen değişiklikleri aynı branch'e yeni commit olarak push et.
