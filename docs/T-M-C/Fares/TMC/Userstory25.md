**TMC-Cyclus- Gebruikersinteractie**

## **User Story 2**

_"Als bezoeker wil ik een bevestiging ontvangen als mijn aankoop gelukt is."_

# **Think-fase**

## **Inspiratieanalyse**

Voor deze user story heb ik gekeken naar hoe bestaande webshops hun orderbevestigingspagina inrichten. Het doel was te achterhalen welke informatie gebruikers verwachten te zien na een succesvolle bestelling.

### **Bron 1** \- **Bol.com orderbevestiging**

![Bol.com bevestiging screenshot](../inspiratieanalysefotos/bol.com2.png)
_Screenshot: Bol.com orderbevestigingspagina - bevestigingsbericht, ordernummer en overzicht van bestelde producten_

Bol.com toont na een bestelling een duidelijke bevestigingspagina met een groot bevestigingsbericht, het ordernummer en een overzicht van de bestelde producten met prijzen. De gebruiker krijgt ook een instructie om zijn inbox te checken voor de bevestigingsmail.

**Wat ik heb overgenomen:**

- Ordernummer zichtbaar op de bevestigingspagina zodat de gebruiker weet wat te zoeken in zijn inbox
- Duidelijk bevestigingsbericht bovenaan de pagina
- Productoverzicht met naam, aantal en prijs als samenvatting van de bestelling

### **Bron 2** \- **Amazon orderbevestiging (amazon.nl)**

![Amazon bevestiging screenshot](../inspiratieanalysefotos/Amazone2.png)

_Screenshot: Amazon orderbevestigingspagina - groene bevestigingsmelding, ordernummer en leveringsinformatie_

Amazon toont een groene bevestigingsmelding bovenaan met het ordernummer. Daaronder staat een samenvatting van de bestelling met producten en bezorginformatie. De pagina geeft de gebruiker vertrouwen dat de bestelling goed is ontvangen.

**Wat ik heb overgenomen:**

- Visueel bevestigingssignaal (vinkje/kleur) zodat de gebruiker direct ziet dat de bestelling gelukt is
- Instructietekst over de bevestigingsmail prominent weergeven

### **Samenvatting ontwerpkeuzes**

| **Keuze**                                  | **Reden / Bron**                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Groen vinkje icoon bovenaan                | Visueel bevestigingssignaal dat direct duidelijk maakt dat de bestelling gelukt is (Amazon) |
| ---                                        | ---                                                                                         |
| Ordernummer zichtbaar op de pagina         | Gebruiker weet naar welk nummer hij moet zoeken in zijn inbox (Bol.com, Amazon)             |
| ---                                        | ---                                                                                         |
| Productoverzicht met naam, aantal en prijs | Gebruiker kan zijn bestelling nog een keer controleren (Bol.com)                            |
| ---                                        | ---                                                                                         |
| Instructietekst over bevestigingsmail      | Gebruiker weet wat hij kan verwachten na de bestelling                                      |
| ---                                        | ---                                                                                         |
| Terug naar Home knop                       | Duidelijke vervolgactie voor de gebruiker na de bevestiging                                 |
| ---                                        | ---                                                                                         |

# **Make-fase**

## **Lo-fi v1** \- **Eerste schets**

![Lo-fi v1](../Fidelityfotos/Low-fidelity/lowfidelityv1.png)
_Foto: Lo-fi v1 eerste handgetekende schets van de bevestigingspagina_

De eerste schets toont een eenvoudige opzet:

- Navigatiebalk bovenaan met Home, Bestsellers, Logo, Deals, Contact
- Bevestigingstekst: 'Bedankt voor je bestelling!'
- Instructietekst: 'bekijk uw inbox/spam voor verdere instructies'
- Winkelwagen sectie met gestreept blok als placeholder voor producten
- Game naam en prijs als placeholder
- Knop 'Terug naar home'

**Ontvangen feedback (medestudent):**

- Productnamen en prijzen expliciet tonen in plaats van gestreept blok
- Totaalbedrag toevoegen onderaan het productoverzicht
- Instructietekst groter en prominenter maken
- Terug naar Home knop direct onder het productoverzicht plaatsen
- Visuele scheiding toevoegen tussen bevestigingsbericht en productoverzicht

![Lo-fi v2](../Fidelityfotos/Low-fidelity/lowfidelityv2.png)

_Foto: Lo-fi v2 verbeterde schets na verwerken van feedback_

Na de feedback uitgebreid met:

- Productnaam expliciet vermeld: 'Shadow of Sultan'
- Productafbeelding als duidelijk blok toegevoegd
- Totaalprijs zichtbaar: €135,99
- Instructietekst groter en leesbaarder
- Knop 'Terug naar home' direct onder het overzicht

## **Mid-fi v1** \- **Eerste digitale wireframe**

![Mid-fi v1](../Fidelityfotos/Medium-fidelity/Mediumfidelityv1.png)
_Screenshot: Mid-fi v1 eerste digitale wireframe van de bevestigingspagina_

Eerste digitale wireframe in Questoria huisstijl met groen vinkje, bevestigingstekst, productoverzicht en bestelknop.

**Ontvangen feedback (medestudent):**

- Card is te breed compacter maken
- Gamepad emoji ziet er niet professioneel uit vervangen door placeholder
- Slechts 1 product zichtbaar meerdere producten tonen
- Knop heeft te afgeronde hoeken consistent maken met Questoria stijl
- Ordernummer ontbreekt toevoegen zodat gebruiker weet wat te zoeken in inbox

## **Mid-fi v2** \- **Na feedback (definitief)**

![Mid-fi v2](../Fidelityfotos/Medium-fidelity/Mediumfidelityv2.png)
_Screenshot: Mid-fi v2 definitief ontwerp na verwerken van feedback_

Het definitieve mid-fi ontwerp:

- Compactere card (440px breed)
- Ordernummer toegevoegd (#QST-20260519)
- Meerdere producten zichtbaar in de lijst
- Productafbeelding als grijs IMG placeholder
- Rechte hoeken op de knop (border-radius: 4px)

# **Check-fase**

## **Testmethode: Gebruikerstest met testkaarten**

### **Testplan**

**Doel:** Controleren of de bevestigingspagina duidelijk is begrijpt de gebruiker dat de bestelling gelukt is en weet hij wat hij moet doen?

**Prototype:** Mid-fi v2 (Questoria bevestigingspagina)

**Testpersonen:** Minimaal 3 testpersonen leeftijd 16 - 40, enige ervaring met online bestellen

**Te testen taken:**

| **#** | **Taak**                              |
| ----- | ------------------------------------- |
| 1     | Controleer of je bestelling gelukt is |
| ---   | ---                                   |
| 2     | Zoek het ordernummer op de pagina     |
| ---   | ---                                   |
| 3     | Wat doe je nu verder na deze pagina?  |
| ---   | ---                                   |

### **Meetcriteria**

**Effectiviteit kan de gebruiker het doel bereiken?**

| **Meting**                                      | **Methode**              |
| ----------------------------------------------- | ------------------------ |
| Taak 1 correct voltooid? (bevestiging gevonden) | Ja / Nee per testpersoon |
| ---                                             | ---                      |
| Taak 2 correct voltooid? (ordernummer gevonden) | Ja / Nee per testpersoon |
| ---                                             | ---                      |
| Taak 3 correct voltooid? (weet vervolgstap)     | Ja / Nee per testpersoon |
| ---                                             | ---                      |
| Aantal fouten of verwarring                     | Tellen per testpersoon   |
| ---                                             | ---                      |

**Efficiëntie hoe snel en makkelijk bereikt de gebruiker het doel?**

| **Meting**                                          | **Methode**                          |
| --------------------------------------------------- | ------------------------------------ |
| Tijd tot voltooiing van alle taken                  | Stopwatch, genoteerd per testpersoon |
| ---                                                 | ---                                  |
| Heeft de gebruiker het ordernummer direct gevonden? | Observatie: ja / nee                 |
| ---                                                 | ---                                  |
| Begreep de gebruiker de instructietekst direct?     | Observatie: ja / nee                 |
| ---                                                 | ---                                  |

### **Testkaarten**

| **Testkaart 1 Controleer je bestelling**                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Stel je voor: je hebt zojuist een bestelling geplaatst in een webshop en je ziet deze pagina._<br><br>**Taak:** Controleer of je bestelling gelukt is.<br><br>**Observeer:** Alle 3 testpersonen zagen het groene vinkje en de bevestigingstekst direct. Niemand hoefde te scrollen. Gemiddelde tijd om bevestiging te vinden: binnen 5 seconden. |
| ---                                                                                                                                                                                                                                                                                                                                                |

| **Testkaart 2 Zoek het ordernummer**                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Je wilt straks je bevestigingsmail controleren._<br><br>**Taak:** Zoek het ordernummer op deze pagina.<br><br>**Observeer:** Alle 3 testpersonen vonden het ordernummer uiteindelijk. Testpersonen moesten even scrollen om het te vinden. Dit geeft aan dat het ordernummer hoger op de pagina geplaatst moet worden. |
| ---                                                                                                                                                                                                                                                                                                                     |

<br/><br/><br/><br/>

| **Testkaart 3 Wat doe je nu?**                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _Je hebt de bevestigingspagina gezien._<br><br>**Taak:** Wat zou je nu doen?<br><br>**Observeer:** _Alle 3 testpersonen klikten op "Terug naar Home"_<br><br>_Alle 3 testpersonen klikten op 'Terug naar Home'. Daarna wilden alle 3 hun bevestigingsmail controleren in hun eigen inbox._ |
| ---                                                                                                                                                                                                                                                                                        |

### **Scoreformulier**

| **Criterium**                        | **Testpersoon 1** | **Testpersoon 2** | **Testpersoon 3** |
| ------------------------------------ | ----------------- | ----------------- | ----------------- |
| Taak 1 voltooid (ja/nee)             | ja                | ja                | ja                |
| ---                                  | ---               | ---               | ---               |
| Taak 2 voltooid (ja/nee)             | ja                | ja                | ja                |
| ---                                  | ---               | ---               | ---               |
| Taak 3 voltooid (ja/nee)             | ja                | ja                | ja                |
| ---                                  | ---               | ---               | ---               |
| Aantal fouten/verwarring             | 0                 | 0                 | 0                 |
| ---                                  | ---               | ---               | ---               |
| Totale tijd (seconden)               | 35                | 42                | 38                |
| ---                                  | ---               | ---               | ---               |
| Ordernummer direct gevonden (ja/nee) | nee               | nee               | nee               |
| ---                                  | ---               | ---               | ---               |
| Instructietekst begrepen (ja/nee)    | ja                | ja                | ja                |
| ---                                  | ---               | ---               | ---               |

### **Verwerkte feedback**

- **Wat ging goed?** Alle 3 de testpersonen voltooiden alle taken succesvol. Het groene vinkje en de bevestigingstekst werden door iedereen direct gezien zonder te scrollen. De instructietekst "bekijk uw inbox of spammap" werd door alle testpersonen direct begrepen.
- **Wat ging minder goed?** Het ordernummer was niet direct zichtbaar alle 3 testpersonen moesten even scrollen om het te vinden. Daarnaast wilden alle testpersonen na de bevestigingspagina direct hun bevestigingsmail controleren, wat aangeeft dat de instructietekst duidelijker kan vermelden waar ze de mail kunnen verwachten.
- **Welke aanpassingen worden doorgevoerd?** Het ordernummer wordt hoger op de pagina geplaatst, direct onder de bevestigingstekst, zodat gebruikers niet hoeven te scrollen. Daarnaast wordt de instructietekst verduidelijkt naar: _"Je ontvangt een bevestigingsmail op het opgegeven emailadres."_ zodat gebruikers direct weten waar ze de bevestiging kunnen vinden.

## **Meenemen naar volgende cyclus**

_(Gebaseerd op testresultaten van testgebruikers)_

Het ontwerp werkt goed. Testpersonen snapten direct dat de bestelling gelukt was. De twee geplande aanpassingen (ordernummer hoger, instructietekst duidelijker) zijn voldoende om het ontwerp te perfectioneren.

**Voor volgende cyclus:**
- Ordernummer prominenter plaatsen
- Instructietekst verfijnen: "Je ontvangt een bevestigingsmail op het opgegeven emailadres"
- Mobile responsiveness testen

**Conclusie:** Dit ontwerp is klaar voor productie.
