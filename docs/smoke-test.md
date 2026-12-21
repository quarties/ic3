# Lista kontrolna przed wydaniem

Sprawdź ręcznie na ebilet.intercity.pl, w przeglądarce z `dist/chrome/` albo `dist/firefox/`. Strona zmienia się bez ostrzeżenia (wersja `1.6.20` w listopadzie 2026, `1.6.30` w grudniu), a testy jednostkowe tych zmian nie widzą.

Zasady:

- Zrób każdy scenariusz raz. Jeden ekran listy to około 50 zapytań (zobacz [Limit IC3](api.md#limit-ic3)). Nie powtarzaj scenariuszy w pętli i nie automatyzuj ich.
- Zapisz wersję serwisu z dołu strony (`version 1.6.xx`) i podaj ją w opisie PR.
- Gdy nie ma plakietek, otwórz konsolę (F12). Wpisy `[IC3] …` mówią, co poszło źle.

Adresy w tabeli to szablony. Zamień `RRRR-MM-DD` na dzień z przyszłości. Kody stacji: Kraków Gł. `85`, Wrocław Gł. `248`, Gdynia Gł. `41`.

| # | Scenariusz | Jak | Oczekiwany wynik |
|---|---|---|---|
| 1 | Połączenie bezpośrednie | Kraków Gł. → Wrocław Gł.: `/wyszukiwanie?dwyj=RRRR-MM-DD&swyj=85&sprzy=248&time=09%3A00&przy=0&sprzez=&ticket100=1010&ticket50=&polbez=0` | Plakietki „N wolnych” pod ceną klasy 1 i klasy 2. W podpowiedzi: tabela zwykłych miejsc (w przedziale, bez przedziału; okno, środek, korytarz), miejsca specjalne i godzina danych. |
| 2 | Przesiadka | Dowolne połączenie z napisem „1 przesiadka”. | Liczba to najmniejsza wartość z odcinków. Podpowiedź ma bloki „Odcinek 1” i „Odcinek 2”. |
| 3 | Pociąg nocny | Wieczorny pociąg z przyjazdem następnego dnia, na przykład Warszawa Centralna → Zakopane. | Nie ma „brak miejsc”, gdy mapa miejsc w serwisie pokazuje wolne miejsca ([#1](https://github.com/quarties/ic3/issues/1)). |
| 4 | Tam i z powrotem | Formularz „Tam i z powrotem”, Gdynia Gł. → Wrocław Gł., dwa różne dni. Adres ma też parametry `backdwyj`, `backswyj`, `backsprzy`. | Plakietki na obu listach: wylotu i „Połączenie z powrotem”. Po zmianie dnia na liście powrotnej: plakietki dla nowego dnia. |
| 5 | Wcześniej, Później, zmiana dnia | Kliknij „Później”, potem strzałkę następnego dnia. | Plakietki na nowych kartach. Karta z tą samą godziną i pociągiem na innym dniu nie dostaje danych ze starego dnia. |

Dla każdego scenariusza sprawdź też, że w zakładce Sieć (F12) zapytania do `api-gateway.intercity.pl/grm/` idą tylko dla kart widocznych na ekranie.
