# Czołko 3D Studio

Multiplayerowa gra przeglądarkowa 3D w stylu **„Kim jestem?” / Czołko** w klimacie studia telewizyjnego. Każdy gracz stoi przy własnym stanowisku z tabliczką z imieniem, jego twarzą jest **obraz na żywo z kamerki** (WebRTC), a nad głową wyświetla się hasło widoczne dla wszystkich **oprócz samego gracza**.

## Funkcje
- **Studio 3D (Three.js):** stanowiska w półkolu/kręgu, reflektory, neony, baner LED, przycisk dzwonka (buzzer), konfetti po odgadnięciu.
- **Ludziki z kamerką na twarzy:** transmisja wideo i audio na żywo (WebRTC peer-to-peer) oraz wskaźnik mówienia. Gdy ktoś nie ma kamerki, wyświetla się stylizowany awatar.
- **Ochrona przed podglądaniem:** serwer nigdy nie wysyła graczowi jego własnego hasła, dopóki go nie odgadnie lub runda się nie skończy.
- **2 tryby haseł:** losowe z 7 polskich kategorii lub własne (każdy wpisuje hasło osobie obok).
- **2 tryby gry:** kolejka (tury) lub swobodne zadawanie pytań.
- **Tryb podglądu z botami:** host może dodać boty, aby przetestować studio 3D samodzielnie.
- **Prywatny notatnik, czat i dzwonek** w bocznym/dolnym panelu.

## Uruchomienie

```bash
npm install
npm start
```

Następnie otwórz w przeglądarce: `http://localhost:3000`.

## Gra ze znajomymi i kamerka (ważne!)
Przeglądarki (Chrome/Edge/Firefox) pozwalają na użycie kamerki i mikrofonu tylko na **`http://localhost`** lub przez **`https://`**.
- **Na tym samym komputerze (test w 2 kartach):** użyj `http://localhost:3000`.
- **Ze znajomymi przez internet (z kamerką):** wrzuć projekt na darmowy hosting Node.js z HTTPS (np. Render, Railway) albo uruchom szybki tunel HTTPS, np. `cloudflared tunnel --url http://localhost:3000`.
- **W sieci lokalnej bez HTTPS:** w Chrome znajomi mogą dodać `http://TWOJE_IP:3000` w `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (albo grać bez kamerki — na awatarach).
