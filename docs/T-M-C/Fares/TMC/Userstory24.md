**TMC-Cyclus Gebruikersinteractie**

## **User Story 1**

_"Als bezoeker wil ik een overzicht van mijn bestelling zien zodat ik deze kan controleren voordat ik afreken."_

# **Think-fase**

## **Inspiratieanalyse**

Voor deze user story heb ik gekeken naar hoe bestaande webshops hun besteloverzicht- en checkoutpagina inrichten. Het doel was te achterhalen welke informatie gebruikers verwachten te zien en hoe dat overzichtelijk gepresenteerd kan worden.

### **Bron 1 - Bol.com**

![Bol.com screenshot](../inspiratieanalysefotos/bol.com.png)

Bol.com toont het besteloverzicht in een tweedelig layout: links de producten met naam, aantal en prijs; rechts een apart overzicht blok met totaal- en eindprijs. De bestelknop staat direct onder het totaal.

**Wat ik heb overgenomen:**

- Scheiding tussen productlijst en totaalprijs in mijn ontwerp staan producten met totaal als eerste blok
- Totaalprijs zichtbaar vóór de bestelknop
- Grote opvallende bestelknop als call-to-action

### **Bron** 2 \- **Amazon (amazon.nl)**

![Amazon screenshot](../inspiratieanalysefotos/amazone.com.png)

Amazon toont het subtotaal direct naast de bestelknop. De knop is groot en opvallend zodat de gebruiker in één oogopslag ziet wat hij betaalt en direct kan doorgaan.

**Wat ik heb overgenomen:**

- Totaalprijs direct boven de bestelknop in mijn ontwerp staat de totaalprijs in het productblok direct boven 'Bestelling plaatsen'
- Grote prominente bestelknop als primaire actie

### **Samenvatting ontwerpkeuzes**

| **Keuze**                                                     | **Reden / Bron**                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| Productoverzicht bovenaan met naam, aantal en prijs per regel | Standaard patroon bij grote webshops (Bol.com, Amazon)             |
| ---                                                           | ---                                                                |
| Totaalprijs zichtbaar in het overzichtblok                    | Gebruiker wil eindprijs zien voordat hij gegevens invult           |
| ---                                                           | ---                                                                |
| Adresgegevens als apart blok onder het productoverzicht       | Logische volgorde: eerst controleren, dan invullen Bol.com, Amazon |
| ---                                                           | ---                                                                |
| Grote 'Bestelling plaatsen' knop onderaan                     | Duidelijke call-to-action (Amazon, Bol.com)                        |
| ---                                                           | ---                                                                |
| Een pagina zonder aparte stappen                              | Past bij de schaal van Questoria als kleinere webshop              |
| ---                                                           | ---                                                                |

#

# **Make-fase**

## **Lo-fi versie 1** \- **Eerste schets**

![Lo-fi v1](../Fidelityfotos/Low-fidelity/lowfidelity1.png)

De eerste schets toont een eenvoudige opzet:

- Blok 'Bestel overzicht' bovenaan
- Veld 'Levering via email'
- Invoervelden voor naam en achternaam
- Knop 'Bestel hier'

**Ontvangen feedback van product owner

- Bestel overzicht tekst schrijven met een beschrijving erbij
- Extra details verwerken (product, verzending, totaalprijs)
- Knoptekst aanpassen: 'Doorgaan naar betaling' in plaats van 'Bestel hier'
- Naam + volledig adres toevoegen (straat, huisnummer, plaats)
- Uitlijning van de blokken verbeteren

##

<br/><br/><br/><br/><br/>**Lo**\-fi versie 2 - Na feedback**  
<br/><br/> ![Lo-fi v2](../Fidelityfotos/Low-fidelity/lowfidelity2.png)

Na de feedback uitgebreid met:

- Bestel overzicht blok: product, verzending via email, totaalprijs
- Gegevens blok: naam, achternaam, e-mail, straat, huisnummer, plaats
- Knop 'Doorgaan naar betaling'
- Meer details in de pagina

## **Mid-fi v1 - Eerste digitale wireframe**

![Mid-fi v1](../Fidelityfotos/Medium-fidelity/Mediumfidelitybeforefeedback.png)

Eerste digitale wireframe met navigatiebalk, bestel overzicht blok, gegevens blok en bestelknop.

**Ontvangen feedback van Product Owner:**

- Telefoonnummer ontbreekt
- Postcode als apart veld toevoegen
- Kleurthema aanpassen naar Questoria huisstijl
- Knoptekst wordt 'Bestelling plaatsen'

## **Mid-fi v2** \- **Na feedback PO (definitief)**

![Mid-fi v2](../Fidelityfotos/Medium-fidelity/Mediumfidelityafterfeedback.png)

Het definitieve mid-fi ontwerp:

- Productenblok: Game 1 (€19,99), Game 2 (€15,98 / Aantal 2), Totaal (€35,97)
- Gegevens: Voornaam, Achternaam, E-mailadres, Telefoonnummer, Straatnaam, Huisnummer, Postcode
- Knop: 'Bestelling plaatsen'  
   <br/><br/>**Check-fase**

## **Testmethode: Gebruikerstest met testkaarten**

### **Testplan**

**Doel:** Controleren of de besteloverzichtpagina duidelijk en gebruiksvriendelijk is kunnen gebruikers hun bestelling controleren en succesvol plaatsen?

**Prototype:** Mid-fi v2 (Questoria besteloverzichtpagina)

**Testpersonen:** Minimaal 3 testpersonen leeftijd 16 - 40, enige ervaring met online bestellen

**Te testen taken:**

| **#** | **Taak**                                                                      |
| ----- | ----------------------------------------------------------------------------- |
| 1     | Controleer welke producten er in je bestelling staan en wat de totaalprijs is |
| ---   | ---                                                                           |
| 2     | Vul je gegevens in om de bestelling te kunnen plaatsen                        |
| ---   | ---                                                                           |
| 3     | Rond de bestelling af                                                         |
| ---   | ---                                                                           |

### **Meetcriteria**

**Effectiviteit kan de gebruiker het doel bereiken?**

| **Meting**                                            | **Methode**              |
| ----------------------------------------------------- | ------------------------ |
| Taak 1 correct voltooid? (producten + prijs gevonden) | Ja / Nee per testpersoon |
| ---                                                   | ---                      |
| Taak 2 correct voltooid? (alle velden ingevuld)       | Ja / Nee per testpersoon |
| ---                                                   | ---                      |
| Taak 3 correct voltooid? (knop gevonden en gebruikt)  | Ja / Nee per testpersoon |
| ---                                                   | ---                      |
| Aantal fouten gemaakt tijdens invullen                | Tellen per testpersoon   |
| ---                                                   | ---                      |

**Efficiëntie - hoe snel en makkelijk bereikt de gebruiker het doel?**

| **Meting**                                      | **Methode**                          |
| ----------------------------------------------- | ------------------------------------ |
| Tijd tot voltooiing van alle taken              | Stopwatch, genoteerd per testpersoon |
| ---                                             | ---                                  |
| Aantal klikken tot 'Bestelling plaatsen'        | Tellen per testpersoon               |
| ---                                             | ---                                  |
| Heeft de gebruiker gezocht naar de totaalprijs? | Nee het stond er al duidelijk        |
| ---                                             | ---                                  |

### **Testkaarten**

| **Testkaart 1 - Controleer je bestelling**                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Stel je voor: je hebt zojuist producten gekozen in een webshop en je bent op de besteloverzichtpagina beland._<br><br>**Taak:** Zoek op welke producten je hebt besteld en wat het totaalbedrag is dat je gaat betalen.<br><br>**Observeer:** _Alle 3 testpersonen keken direct naar het productblok bovenaan_<br><br>_Niemand hoefde te scrollen_<br><br>_Prijs direct gevonden: ja bij alle 3_<br><br>_Tijden: 135, 110, 140 seconden (dat is wel de totale tijd voor alle 3 taken samen, niet alleen taak 1)_ |
| ---                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

| **Testkaart 2 - Vul je gegevens in**                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Je wilt de bestelling nu afmaken._<br><br>**Taak:** Vul alle benodigde gegevens in op de pagina.<br><br>**Observeer:** _Alle 3 testpersonen voltooiden taak 2 succesvol_<br><br>_Aantal fouten: 0 bij alle 3, dus iedereen begreep welke velden ingevuld moesten worden_<br><br>_Geen verwarring over verplichte velden_ |
| ---                                                                                                                                                                                                                                                                                                                       |

| **Testkaart 3 - Plaats de bestelling**                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Je hebt alle gegevens ingevuld._<br><br>**Taak:** Rond de bestelling af.<br><br>**Observeer:** _Alle 3 testpersonen voltooiden taak 3 succesvol_<br><br>_Testpersoon 1 vond de knop het snelst (5 klikken), testpersoon 2 en 3 hadden meer klikken nodig (8 en 9)_<br><br>_Dit suggereert dat testpersoon 2 en 3 even gezocht hebben naar de knop of ergens anders op geklikt hebben voor ze hem vonden_ |
| ---                                                                                                                                                                                                                                                                                                                                                                                                       |

###

<br/>**Scoreformulier**

| **Criterium**                  | **Testpersoon 1** | **Testpersoon 2** | **Testpersoon 3** |
| ------------------------------ | ----------------- | ----------------- | ----------------- |
| Taak 1 voltooid (ja/nee)       | ja                | ja                | ja                |
| ---                            | ---               | ---               | ---               |
| Taak 2 voltooid (ja/nee)       | ja                | ja                | ja                |
| ---                            | ---               | ---               | ---               |
| Taak 3 voltooid (ja/nee)       | ja                | ja                | ja                |
| ---                            | ---               | ---               | ---               |
| Aantal fouten (invullen)       | 0                 | 0                 | 0                 |
| ---                            | ---               | ---               | ---               |
| Totale tijd (seconden)         | 135               | 110               | 140               |
| ---                            | ---               | ---               | ---               |
| Aantal klikken                 | 5                 | 8                 | 9                 |
| ---                            | ---               | ---               | ---               |
| Prijs direct gevonden (ja/nee) | ja                | ja                | ja                |
| ---                            | ---               | ---               | ---               |

**Wat ging goed?** Alle 3 de testpersonen voltooiden alle taken succesvol. De totaalprijs werd door iedereen direct gevonden zonder te scrollen. Het aantal fouten tijdens het invullen was bij alle testpersonen 0, wat aangeeft dat de gegevensblokken duidelijk en logisch zijn ingedeeld. De gemiddelde tijd was ongeveer 128 seconden, wat aangeeft dat de pagina efficiënt te gebruiken is.

**Wat ging minder goed?** Het aantal klikken verschilde per testpersoon (5, 8 en 9 klikken). Testpersoon 2 en 3 hadden meer klikken nodig om de bestelling af te ronden, wat erop kan wijzen dat de "Bestelling plaatsen" knop niet altijd direct opviel.

**Welke aanpassingen worden doorgevoerd?** Op basis van de testresultaten zijn er geen grote aanpassingen nodig. Wel wordt gekeken of de "Bestelling plaatsen" knop visueel prominenter gemaakt kan worden zodat testpersonen minder klikken nodig hebben om de bestelling af te ronden.

## **Meenemen naar volgende cyclus**

De besteloverzichtpagina is zeer succesvol getest en voelt intuïtief voor gebruikers. Het ontwerp is goed gevalideerd met succes en minimale fouten. 

**Voor verbetering in de volgende cyclus:**
- **Knopprominentie:** De "Bestelling plaatsen" knop kan nog iets visueel prominenter gemaakt worden (grotere grootte, meer contrast of sticky positioning) zodat testpersoon 2 en 3 de knop sneller hadden kunnen vinden (5 klikken vs 8-9 klikken)
- **Performance behouden:** De huidige opzet met duidelijke blokken en heldere veldlabels moet behouden blijven - dit werkt uitstekend
- **Mobile responsiveness:** Testen op mobiele apparaten om er zeker van te zijn dat de pagina ook op kleinere schermen even duidelijk is

**Conclusie:** Het ontwerp is waarschijnlijk klaar voor productie met de kleine aanpassing aan de knopprominentie.
