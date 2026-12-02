# the Webshop

## Projectbeschrijving en studiemateriaal
Meer informatie vind je op de [HBO-ICT Knowledgebase](https://knowledgebase.hbo-ict-hva.nl/3_onderwijs/se/2526-s2/webshop/).


## Project starten

1. Clone dit project met Git naar je computer, dit kan je via de terminal doen met een `git clone` commando of vanuit Visual Studio Code zelf 
2. Open na het clonen de map in Visual Studio Code met `File > Open Folder...`.
3. Ga in de menubalk naar `View > Open View...` en zoek naar "NPM". Als je nu in de `Explorer` sectie van de linker menubalk op de `package.json` klikt, krijg je een extra paneel erbij met de naam "NPM Scripts". 
4. In het "NPM Scripts"-paneel, klik met rechts op `package.json` en klik op `Run Install`, of voer handmatig `npm install` in een terminal uit.
5. In [database.sql](database.sql) staat een sql script om een database aan te maken met een session tabel.
6. In [.env](src/api/.env) dien je de database connectie te configuren.
7. Start de server applicatie. Klik nu op de pijl achter `dev` onder `src\api\package.json`, of voer handmatig `npm run dev` vanuit de juiste map in een termimal uit.
    - Via de build tool [esbuild](https://esbuild.github.io/) wordt er een lokale server opgestart. Als je de URL uit de terminal (als het goed is: http://127.0.0.1:3001) in de browser opent, zie je de tekst "Welcome to the API!". Wijzigingen die je maakt in de code worden nu realtime (direct) herladen!
8. Start de client applicatie. Klik nu op de pijl achter `dev` onder `src\web\package.json`, of voer handmatig `npm run dev` vanuit de juiste map in een termimal uit.
    - Via de build tool [Vite](https://vitejs.dev/) wordt er een lokale server opgestart. Als je de URL uit de terminal (als het goed is: http://127.0.0.1:3000) in de browser opent, zie je welcomePagina.
   
