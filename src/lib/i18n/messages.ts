import type { Locale } from "./locale";

/**
 * Sajtens texter, på svenska, engelska och tyska.
 *
 * En platt ordlista med nycklar i stället för en fil per språk: så står de
 * tre språken bredvid varandra, och den som lägger till en text ser direkt
 * att två översättningar saknas. En nyckel utan översättning faller tillbaka
 * på svenskan — hellre ett svenskt ord mitt i en tysk mening än en tom ruta.
 *
 * Platshållare skrivs {namn} och fylls av t(). Ordföljden skiljer sig mellan
 * språken, så varje språk bär hela meningen, aldrig hopklistrade bitar.
 *
 * Fackorden är sågverkets: ett paket virke är "package"/"Paket", en
 * truckströläggare lägger "sticks"/"Stapelleisten", och en truckgata är
 * "forklift aisle"/"Staplergasse".
 */
export type Messages = Record<string, string>;

export const MESSAGES: Record<Locale, Messages> = {
  sv: {
    /* Sidhuvud */
    "top.project": "Projekt",
    "top.projectName": "Projektnamn",
    "top.questions": "Frågor",
    "top.undo": "Ångra (Ctrl+Z)",
    "top.redo": "Gör om (Ctrl+Shift+Z)",
    "top.view": "Vy",
    "top.view.plan": "Plan",
    "top.view.model": "Modell",
    "top.language": "Språk",
    "top.history": "Historik",
    "top.historyTitle": "Vad som hänt i projektet: underlag, frågor, ändringar",
    "top.admin": "Admin",
    "top.myProposals": "Mina förslag",
    "top.logIn": "Logga in",
    "top.logOut": "Logga ut",
    "role.customer": "Kund",
    "role.sales": "Säljare",
    "role.admin": "Admin",

    /* Startsidan */
    "onboarding.kicker": "Digital förstudie på 15 minuter",
    "onboarding.title": "Bygg din anläggning",
    "onboarding.lead":
      "Dra in maskinerna du vill ha, ställ dem där de ska stå och se anläggningen växa i planvy och 3D. Måtten är maskinernas egna och kontrolleras mot ett regelverk. Ingen inloggning krävs för att bygga.",
    "onboarding.template.title": "Börja från en mall",
    "onboarding.template.body":
      "Fyra vanliga pakethanteringslinjer att utgå ifrån och ändra.",
    "onboarding.template.meta": "Snabbast",
    "onboarding.scratch.title": "Bygg från grunden",
    "onboarding.scratch.body":
      "Tom canvas, full kontroll över maskinval och ordning.",
    "onboarding.scratch.meta": "Om du vet vad du vill",
    "onboarding.templates": "Mallar",
    "onboarding.machineCount": "{count} maskiner",
    "onboarding.continue": "Fortsätt till konfiguratorn",
    "onboarding.disclaimer":
      "Prototyp med placeholder-maskindata. Priser är påhittade.",

    /* Katalogen och linjen */
    "sidebar.machines": "Maskiner",
    "sidebar.search": "Sök maskin…",
    "sidebar.addHint":
      "Dra maskinen dit den ska stå, eller klicka för att lägga den på ledig yta.",
    "sidebar.line": "Linjen",
    "sidebar.count": "{count} st",
    "sidebar.flow": "Flöde",
    "sidebar.flowHint":
      "Maskinerna står där du ställer dem. Pilarna i ritningen visar åt vilket håll varje maskin tar emot och lämnar paket — de kopplar ingenting, de berättar bara vad maskinen klarar.",

    /* Ritningen */
    "cad.plan": "Planvy",
    "cad.zones": "Visa zoner",
    "cad.snap": "snapp {mm} mm",
    "cad.turn": "Vrid 90° (skift för andra hållet, eller tangent R)",
    "cad.fit": "Passa in",

    /* Inspektorn */
    "inspector.title": "Inspektor",
    "inspector.collapse": "Fäll in ›",
    "inspector.rotation": "Rotation",
    "inspector.turnCw": "Vrid 90° medurs (R)",
    "inspector.turnCcw": "Vrid 90° moturs (skift + R)",
    "inspector.mirror": "Spegelvänd maskinen",
    "inspector.note": "Anteckning",
    "inspector.notePlaceholder":
      "T.ex. befintlig maskin som flyttas, eller något leverantören behöver veta.",
    "inspector.noteHint":
      "Följer med till offertunderlaget. Påverkar varken mått eller pris.",
    "inspector.price": "Pris",
    "inspector.priceOnRequest": "Lämnas av INKAB",
    "inspector.priceOnRequestHint": "Kontakta oss för offert på anläggningen.",
    "inspector.options": "Optioner",
    "inspector.variants": "Utföranden",
    "inspector.nudge": "Finjustera",
    "inspector.remove": "Ta bort ur linjen",
    "inspector.empty": "Markera en maskin eller ett ritat objekt.",

    /* Statusraden */
    "status.size": "Mått",
    "status.area": "Yta",
    "status.capacity": "Kapacitet",
    "status.bottleneck": "Flaskhals: {name}",
    "status.listPrice": "Listpris",
    "status.priceRange": "Prisintervall",
    "status.noIssues": "Inga anmärkningar",
    "status.errors": "{count} fel",
    "status.warnings": "{count} varningar",
    "status.errorsAndWarnings": "{errors} fel, {warnings} varn.",

    "sidebar.hall": "Hall och zoner",
    "sidebar.length": "Längd",
    "sidebar.width": "Bredd",
    "sidebar.height": "Höjd",
    "sidebar.tools": "Ritverktyg",
    "sidebar.drawHint":
      "Dra maskiner, zoner och väggar i vyn. Snapp {mm} mm. Vrid med R, eller med handtaget vid det markerade objektet.",
    "sidebar.noMatch": "Ingen maskin matchar sökningen.",
    "sidebar.lineEmpty": "Linjen är tom. Lägg till en maskin ovanför.",
    "sidebar.product": "Paketet",
    "sidebar.packageLength": "Paketlängd",
    "sidebar.widthMin": "Minsta virkesbredd",
    "sidebar.widthMax": "Största virkesbredd",
    "sidebar.target": "Målkapacitet",
    "sidebar.quote": "Offert",
    "sidebar.share": "Kopiera delningslänk",
    "sidebar.shareCopied": "Länk kopierad",
    "sidebar.shareLong":
      "Länken blev lång. Skicka den som klickbar länk — vissa e-postklienter bryter långa adresser och då går den inte att öppna.",
    "sidebar.shareCopy": "Kopiera länken:",
    "tool.select": "Markera",
    "tool.wall": "Vägg",
    "tool.door": "Port",
    "tool.zone": "Zon",

    "sidebar.addZone": "Lägg till {zone}",
    "sidebar.drawnCount": "{count} ritade objekt",
    "sidebar.clear": "Rensa",
    "common.remove": "Ta bort",
    "zone.truck": "Truckzon",
    "zone.truck.hint":
      "Dra en rektangel där trucken kör eller hämtar. Ytan hålls fri, och reglerna ser den som truckgata.",
    "zone.nogo": "Spärrad yta",
    "zone.nogo.hint":
      "Dra en rektangel över det som inte får byggas för: en pelare, en trappa, en ledning i golvet.",
    "zone.storage": "Lageryta",
    "zone.storage.hint":
      "Upplag, buffert eller mellanlager. Ytan är kundens, och ingen maskin ska stå i den.",
    "zone.operator": "Operatörsplats",
    "zone.operator.hint":
      "Där någon står och arbetar: pulpet, manöverplats, kontrollplats. Ska vara fri.",
    "zone.service": "Serviceyta",
    "zone.service.hint":
      "Yta som behövs för underhåll: byta knivar, dra ut en axel, komma åt med en travers.",
    "zone.electrical": "Elcentral",
    "zone.electrical.hint":
      "Elcentral, styrskåp eller frekvensomriktare. Ska stå fritt och nås utan att klättra.",
    "zone.foundation": "Fundament",
    "zone.foundation.hint":
      "Grop, fundament eller förstärkt golv. En maskin får stå här — det är därför ytan finns.",
    "zone.other": "Egen zon",
    "zone.other.hint":
      "En markering med eget namn. Syns i planen och följer med offerten, men varnar aldrig.",
    "inspector.drawn": "Ritat objekt",
    "inspector.zoneKind": "Sorts zon",
    "inspector.name": "Namn",
    "inspector.nothing":
      "Inget markerat. Klicka på ett objekt i vyn eller i linjelistan.",
    "inspector.posX": "Position X",
    "inspector.posY": "Position Y",
    "inspector.lengthX": "Längd (X)",
    "inspector.widthY": "Bredd (Y)",
    "inspector.height": "Höjd",
    "inspector.turn90": "Vrid 90°",
    "inspector.mirrorHint":
      "Spegelvänder maskinen tvärs flödet, så att pulpeten hamnar på andra sidan (S)",
    "inspector.mirrored": "Speglad",
    "inspector.mirrorDo": "Spegla",
    "cad.mirror": "Spegelvänd maskinen (S)",
    "submit.title": "Begär offert",
    "submit.identify":
      "Vi behöver veta vem som frågar för att kunna svara. Fyll i namn och e-post nedan, eller",
    "submit.logIn": "logga in",
    "submit.signedIn":
      "Inskickas som {name}. Ändra uppgifterna nedan om någon annan ska ha svaret.",
    "submit.emptyLine":
      "Underlaget innehåller ingen maskin. Lägg till minst en i steget Anläggningen innan du skickar in.",
    "submit.missing": "Saknas: {what}.",
    "submit.needMachine": "minst en maskin",
    "submit.needName": "ditt namn",
    "submit.needEmail": "en giltig e-postadress",
    "submit.close": "Stäng",
    "submit.lead":
      "Underlag {reference} med {machines} maskiner går till INKAB: maskinlistan, planritningen, zonerna och dina anteckningar. Vi hör av oss med ett prisförslag.",
    "submit.name": "Ditt namn",
    "submit.email": "E-post",
    "submit.company": "Företag",
    "submit.phone": "Telefon",
    "submit.message": "Meddelande",
    "submit.messagePlaceholder":
      "Något vi bör veta? När anläggningen ska stå klar, vad som redan finns på plats, vad ni är osäkra på.",
    "submit.send": "Skicka in",
    "submit.sending": "Skickar…",
    "submit.privacy":
      "Vi använder uppgifterna för att svara på din förfrågan, inget annat. Inget konto behövs.",
    "submit.thanks":
      "Tack — underlag {reference} är inskickat. Vi återkommer till dig.",
    "submit.next":
      "Du behöver inte göra något mer. Spara gärna ner PDF:en, så har du samma underlag som vi.",
    "submit.notPersisted":
      "Underlaget togs emot, men den här servern sparar inte över omstart. Ladda ner PDF:en och skicka den med, så att inget går förlorat.",
    "submit.done": "Klart",
    "submit.failed": "Servern svarade {status}. Underlaget skickades inte.",
    "submit.offline": "Nätverket svarade inte. Underlaget skickades inte.",
    "submit.logged": "Skickade in offerten {reference} till INKAB",
    "area.zones.kind": "Sorts zon",
    "area.zones.kindHelp":
      "Vad ytan är avgör vad regelverket säger om den. En truckzon ska hållas fri, en spärrad yta får ingen maskin stå i, ett fundament är tvärtom där en maskin ska stå.",
    "tool.measure": "Mät",
    "tool.wallHint":
      "Dra åt det håll väggen ska gå. Den låses till närmaste axel och blir {mm} mm tjock.",
    "tool.doorHint":
      "Dra där porten sitter, i x- eller y-led. Låses till närmaste axel.",
    "tool.truckHint":
      "Dra en rektangel där trucken kör eller hämtar. Kan vara en hel gata eller bara en hämtzon.",
    "tool.nogoHint": "Dra en rektangel för att spärra en yta.",
    "tool.measureHint":
      "Dra mellan två punkter för att mäta. Änden fäster i hörn, och linjen låses till 0, 45 och 90 grader när den ligger nära. Håll Skift för att alltid låsa vinkeln.",
    "inspector.aux": "Hjälpobjekt",
    "inspector.catalogue": "Katalog",
    "inspector.pos": "Position",
    "inspector.dims": "Mått L×B×H",
    "inspector.position": "Position X, Y",
    "inspector.capacity": "Kapacitet",
    "inspector.power": "Effekt",
    "inspector.air": "Tryckluft",
    "inspector.pit": "Grop",
    "inspector.lead": "Leveranstid",
    "inspector.clearance": "Maskinzon",
    "inspector.unverified":
      "Måtten är uppskattade och inte kontrollerade mot ritning.",
    "inspector.product": "Produktinformation",
    "inspector.settings": "Inställningar",
    "inspector.variant": "Utförande",
    "inspector.stepDownload": "Ladda ner STEP",
    "inspector.stepLogin":
      "STEP-filer kräver inloggning. Prototypen levererar inga CAD-filer.",
    "inspector.stepMissing":
      "{file} finns inte i prototypen. I skarpt läge levereras en signerad, loggad nedladdning.",
    "dialog.close": "Stäng",
    "auth.email": "E-post",
    "auth.password": "Lösenord",
    "auth.name": "Namn",
    "auth.company": "Företag",
    "auth.failed": "Kunde inte nå servern.",
    "quote.yes": "Ja",
    "quote.no": "Nej",
    "auth.register": "Skapa konto",
    "auth.minPassword": "Minst 8 tecken.",
    "auth.busy": "Arbetar…",
    "auth.cancel": "Avbryt",
    "auth.missing": "Fyll i e-post och lösenord.",
    "auth.wrong": "Fel e-postadress eller lösenord.",
    "auth.invalid":
      "Kontrollera uppgifterna: giltig e-post, namn och ett lösenord på minst 8 tecken.",
    "auth.taken": "E-postadressen är redan registrerad.",
    "auth.error": "Något gick fel.",
    "auth.note":
      "Konton behövs för att spara projekt, se priser och ladda ner underlag.",

    /* Regelverket */
    "rule.reversed.t": "Maskinen står åt fel håll",
    "rule.reversedOut.d":
      "Utgången på {a} möter utgången på {b}. En av dem är vriden ett halvt varv — vrid den med R eller handtaget så att paketen går in i nästa maskin.",
    "rule.reversedIn.d":
      "Ingången på {a} möter ingången på {b}. En av dem är vriden ett halvt varv — vrid den med R eller handtaget.",
    "model.dragHint": "Dra för att flytta",
    "model.turnLeft": "Vrid moturs",
    "model.turnRight": "Vrid medurs",
    "model.remove": "Ta bort maskinen",
    "model.removeDrawn": "Ta bort",
    "model.drawHint": "Dra på golvet. Mått och portavstånd ser du i planvyn.",
    "model.orbit": "Kamera",
    "model.tiltUp": "Luta uppåt",
    "model.tiltDown": "Luta nedåt",
    "model.rotateLeft": "Vrid vyn åt vänster",
    "model.rotateRight": "Vrid vyn åt höger",
    "model.fit": "Passa",
    "model.zoomIn": "Zooma in",
    "model.zoomOut": "Zooma ut",
    "model.view.overview": "Översikt",
    "model.view.top": "Uppifrån",
    "model.view.infeed": "Från inmatningen",
    "model.view.side": "Från sidan",
    "model.view.outfeed": "Från utlastningen",
    "nav.title": "Ditt projekt",
    "area.hall.title": "Hallens mått",
    "area.site.title": "Lokalen",
    "area.site.why":
      "Hallens mått, väggar, portar, pelare och det som redan står i lokalen. Allt som påverkar var de nya maskinerna kan placeras.",
    "area.plant.title": "Anläggningen",
    "area.plant.why":
      "Dra in maskinerna från biblioteket överst och placera dem i hallen. Maskiner snäpper mot varandra. Markera en maskin för att ställa in den här.",
    "area.optional": "Valfritt",
    "area.optionalStep": "Valfritt steg",
    "area.stepOf": "Steg {n} av {total}",
    "area.quote.name": "Projektnamn",
    "area.quote.nameHelp":
      "Står överst på offerten, i filnamnet på PDF:en och i det vi ser när du skickar in.",
    "top.projectNamePlaceholder": "Namnge projektet",
    "top.projectNameHint": "Projektnamnet står överst på offerten",
    "nav.status.doors": "{count} portar",
    "nav.status.noMachines": "Inga maskiner än",
    "model.note": "Modellvy, mått i meter",
    "model.scaleUnit": "m",
    "model.clearHeight": "fri höjd {h} m",
    "area.hall.why":
      "Längd, bredd och fri höjd. Allt annat mäts mot lokalen, och offerten bygger på att anläggningen får plats.",
    "area.walls.title": "Väggar och portar",
    "area.walls.why":
      "Var trucken kör in och ut, och väggar inne i hallen. Portarna avgör var paketen kan komma in och lämnas.",
    "area.zones.title": "Zoner",
    "area.zones.why":
      "Allt du vill markera i hallen: truckzonen, lagerytan, operatörsplatsen, elcentralen, pelaren som inte får byggas för. Du väljer sorts zon och ritar — regelverket vet vad varje sort betyder.",
    "area.machines.title": "Maskinkatalog",
    "area.machines.why":
      "Dra in maskinerna dit de ska stå, i planen eller i modellvyn. Varje maskin blir en rad i offerten.",
    "area.line.title": "Maskinerna i linjen",
    "area.line.why":
      "Det du har valt, i flödesordning, och vad regelverket säger om det. Fel behöver rättas innan offerten är rimlig.",
    "area.product.title": "Paket och kapacitet",
    "area.product.why":
      "Paketets mått och vikt, virkesbredden och hur många paket i timmen. Ange dem innan du väljer maskiner: regelverket kontrollerar maskinerna mot siffrorna, och transportörernas längd följer paketet.",
    "area.quote.title": "Offertunderlag",
    "area.quote.why":
      "Kontrollera underlaget och skicka det till INKAB. Säljaren öppnar samma ritning som du ser.",
    "area.collapse": "Fäll in panelen (F)",
    "area.panel": "Panel",
    "area.next": "Nästa: {title}",
    "area.previous": "Föregående",
    "area.remove": "Ta bort",
    "area.tools": "Verktyg",
    "area.hall.size": "Mått",
    "area.hall.heightTitle": "Fri höjd",
    "area.hall.heightHelp":
      "Den lägsta höjden under tak, balkar eller kranbanor. Regelverket varnar om en maskin är högre.",
    "area.walls.list": "Portar och väggar",
    "area.walls.empty":
      "Inga portar eller väggar ännu. Välj Rita port och dra längs hallens kant.",
    "area.zones.list": "Ritade zoner",
    "area.zones.empty": "Inga zoner ritade än. Behövs inga kan du gå vidare.",
    "area.line.list": "{count} maskiner",
    "area.line.empty":
      "Inga maskiner ännu. Öppna Maskinkatalog och dra in den första.",
    "area.line.check": "Kontroll",
    "area.line.clean": "Regelverket hittar inga problem.",
    "area.line.issues":
      "Regelverket hittar {errors} fel och {warnings} varningar.",
    "area.line.showIssues": "Visa anmärkningarna",
    "area.product.width": "Virkesbredd",
    "area.product.widthHelp":
      "Det smalaste och det bredaste virket som ska köras. Maskinernas portar måste klara hela spannet.",
    "area.product.package": "Paketet",
    "area.product.height": "Pakethöjd",
    "area.product.weight": "Paketvikt",
    "area.product.targetHelp":
      "Hur många paket i timmen linjen ska klara. Maskiner under målet blir en varning.",
    "area.quote.summary": "Sammanfattning",
    "area.quote.machines": "{count} maskiner",
    "area.quote.hall": "Hall {l} × {w} m",
    "area.quote.errors": "{count} fel att rätta",
    "area.quote.noErrors": "Inga fel",
    "area.quote.disclaimer":
      "Prisindikation, ej bindande offert. Verklig anläggning kräver platsbesök och konstruktionsgranskning.",
    "nav.status.walls": "{doors} portar, {walls} väggar",
    "nav.status.zones": "{count} zoner",
    "nav.status.machines": "{count} maskiner",
    "nav.status.lineOk": "Inga anmärkningar",
    "nav.status.lineIssues": "{errors} fel, {warnings} varningar",
    "nav.status.quote": "Pris, ritning, delning",
    "onboarding.loadingCatalogue":
      "Hämtar maskinkatalogen — mallen öppnas så fort den är här.",
    "dim.saved": "Sparat mått",
    "dim.savedTip":
      "Klicka för att markera. Den markerade måttlinjens ändar går att dra och fäster i hörn; Skift låser vinkeln till 0, 45 eller 90 grader.",
    "dim.note": "Vad mäts?",
    "dim.notePlaceholder": "T.ex. fritt mellan pelarna",
    "dim.from": "Från",
    "dim.to": "Till",
    "dim.help":
      "Måttet syns på ritningen, i offertunderlaget och i DXF-filen. Det påverkar inte layouten.",
    "dim.list": "Sparade mått",
    "dim.listHelp":
      "Mät med Mät avstånd (M) och välj Spara mått i rutan som dyker upp, så ligger måttet kvar på ritningen.",
    "dim.empty": "Inga sparade mått. Mät med M och välj Spara mått.",
    "dim.noticeTitle": "Uppmätt",
    "dim.saveMeasure": "Spara mått",
    "dim.discard": "Ta bort",
    "dim.noticeKeys": "Enter sparar, Esc tar bort",
    "dim.full":
      "Ritningen rymmer högst {max} mått. Ta bort ett för att spara ett nytt.",
    "quote.kicker": "Offertunderlag, utkast",
    "quote.reference": "Underlag",
    "quote.date": "Datum",
    "quote.validUntil": "Prisindikation t.o.m.",
    "quote.preparedBy": "Framtaget av",
    "quote.customer": "Kund",
    "quote.company": "Företag",
    "quote.companyPlaceholder": "Kundens företag",
    "quote.contact": "Kontakt",
    "quote.contactPlaceholder": "Namn hos kunden",
    "quote.site": "Anläggning",
    "quote.sitePlaceholder": "Ort eller sågverk",
    "quote.yourReference": "Er referens",
    "quote.yourReferencePlaceholder": "Kundens eget projektnummer",
    "quote.summary": "Sammanfattning",
    "quote.totalSize": "Totalmått",
    "quote.floorArea": "Golvyta inkl. gångar",
    "quote.capacity": "Kapacitet",
    "quote.perHour": "{count} pkt/h",
    "quote.agreedPrice": "Avtalat pris",
    "quote.price": "Pris",
    "quote.priceByInkab": "Lämnas av INKAB",
    "quote.money": "{v} kr",
    "quote.millions": "{v} Mkr",
    "quote.issuesBoth": "{errors} fel och {warnings} varningar i layouten.",
    "quote.issuesErrors": "{errors} fel i layouten.",
    "quote.issuesWarning": "{warnings} varning i layouten.",
    "quote.issuesWarnings": "{warnings} varningar i layouten.",
    "quote.issuesMustFix":
      "Underlaget går att ta fram ändå, men felen måste lösas innan anläggningen kan byggas:",
    "quote.issuesReview":
      "Underlaget går att ta fram ändå, men punkterna bör gås igenom med konstruktör:",
    "quote.plan": "Planritning",
    "quote.planNote": "Skala enligt skalstock, {reference}",
    "quote.planOf": "Planritning över {name}",
    "quote.machineList": "Maskinlista",
    "quote.col.pos": "Pos",
    "quote.col.name": "Benämning",
    "quote.col.sku": "Artikel",
    "quote.col.size": "Mått l × b × h",
    "quote.col.options": "Optioner",
    "quote.col.qty": "Antal",
    "quote.col.rowPrice": "Radpris",
    "quote.emptyLine": "Linjen är tom",
    "quote.total.machines": "Maskiner",
    "quote.total.install": "Montage",
    "quote.total.control": "El och styr",
    "quote.total.freight": "Frakt",
    "quote.listPrice": "Listpris",
    "quote.sumExVat": "Summa exkl. moms",
    "quote.margin": "Marginal (visas ej för kund)",
    "quote.loginForPrices":
      "Logga in för att se listpriser. Utan inloggning visas bara ett intervall.",
    "quote.priceNote":
      "Listpris enligt {book}, exkl. moms. Montage och styr ingår som påslag.",
    "quote.priceNoteGuest": "Pris lämnas av INKAB. Kontakta oss för offert.",
    "quote.adjust.fixed": "Avtalat totalpris",
    "quote.adjust.discount": "Avdrag {percent} %",
    "quote.adjust.other": "Justering",
    "quote.technical": "Tekniska förutsättningar",
    "quote.power": "Elmatning",
    "quote.air": "Tryckluft",
    "quote.none": "Ingen",
    "quote.nonePlural": "Inga",
    "quote.pits": "Gropar i golvet",
    "quote.pitCount": "{count} st",
    "quote.clearHeight": "Fri takhöjd",
    "quote.hall": "Hall",
    "quote.leadTime": "Leveranstid",
    "quote.weeks": "{count} veckor",
    "quote.manufacturing": "Tillverkning",
    "quote.assembly": "Montage på plats",
    "quote.bottleneck": "Flaskhals",
    "quote.noBottleneck": "Ingen identifierad",
    "quote.basis": "Mått och virke",
    "quote.assumptions": "Antaganden och avgränsningar",
    "quote.draft": "Utkast",
    "quote.assume.floor":
      "Plant betonggolv med minst 25 kN/m² bärighet, och att befintlig linje lämnar paket på 900 mm höjd.",
    "quote.assume.truck":
      "Truckgator och hämtzoner är de kunden ritat in; ingen är antagen åt er.",
    "quote.truck.none":
      "Ingen truckgata är inritad — trucktrafiken är alltså inte prövad mot layouten.",
    "quote.truck.one":
      "{count} truckyta inritad, smalaste fria bredd {width} m.",
    "quote.truck.many":
      "{count} truckytor inritade, smalaste fria bredd {width} m.",
    "quote.assume.dims": "Måtten kommer ur maskinbiblioteket.",
    "quote.assume.unverified":
      "{count} av {total} maskiner har uppskattade mått som inte är kontrollerade mot ritning.",
    "quote.assume.verified":
      "Samtliga ingående maskiner har kontrollerade mått.",
    "quote.assume.unpriced":
      "{count} maskiner saknar pris i katalogen och ingår inte i summan: {names}. Priset lämnas av INKAB.",
    "quote.assume.unpricedOne":
      "{names} saknar pris i katalogen och ingår inte i summan. Priset lämnas av INKAB.",
    "quote.assume.excluded":
      "Elprojektering, riskanalys, hallmätning, fundamentritningar och byggnadsarbeten ingår inte.",
    "quote.assume.vat":
      "Priser är exklusive moms och gäller leverans fritt vår fabrik om inget annat avtalas.",
    "quote.assume.disclaimer":
      "Underlaget är genererat ur konfiguratorn och är en prisindikation, inte en bindande offert. Det granskas av säljare innan utskick. Frågor: {phone}.",
    "quote.footer":
      "Underlag {reference}, {today}. Prisindikation, ej bindande offert.",
    "quote.back": "Tillbaka till vyn",
    "quote.downloadPdf": "Ladda ner PDF",
    "quote.submit": "Skicka in offert",
    "quote.toolbarHint":
      "PDF:en är satt för A4 och sparas med webbläsarens utskrift. Skickar du in offerten går underlaget till INKAB tillsammans med dina kontaktuppgifter.",
    "quote.legend.machine": "Maskin, siffran är positionen i maskinlistan",
    "quote.legend.aux": "Pulpet och magasin",
    "quote.legend.zone": "Maskinzon — fritt utrymme som måste hållas",
    "quote.legend.note":
      "Måtten är i meter. Ritningen är genererad ur konfigurationen och ersätter inte en måttsatt anläggningsritning.",
    "csv.length": "Längd (m)",
    "csv.width": "Bredd (m)",
    "csv.height": "Höjd (m)",
    "csv.power": "Effekt (kW)",
    "csv.rowPrice": "Radpris (kr)",
    "template.projectName": "{name} — förstudie",
    "template.newProject": "Ny anläggning",
    "template.strolinje.name": "Truckströläggning – enkel",
    "template.strolinje.desc":
      "Rullbana in, truckströläggare med magasin, lättpress, bandomföring och buffert ut.",
    "template.multilinje.name": "Truckströläggning – multi",
    "template.multilinje.desc":
      "Multiströläggare med vakuumlyft, hydraulisk press och automatisk bandomföring.",
    "template.demo.name": "Demoanläggning",
    "template.demo.desc":
      "En hall på 60 × 30 m som någon redan ritat: femton maskiner där de står, tre portar, fem zoner och två mått. Öppnas precis som den ritades.",
    "template.underslag.name": "Underslagsläggning",
    "template.underslag.desc":
      "Underslagsläggare med höj- och sänkbar transportör, sidoskydd och bandning.",
    "template.komplett.name": "Komplett pakethantering",
    "template.komplett.desc":
      "Ströläggning, press, sidoskydd, bandning och emballering fram till utlastning.",
    "draw.pickupOutfeed": "Hämtzon utlastning",
    "draw.pickup": "Hämtzon",
    "draw.door": "Port {letter}",
    "draw.wall": "Vägg {n}",

    "diag.title": "Diagnostik, {count} poster",
    "diag.show": "Visa i vyn",
    "diag.close": "Stäng",
    "rule.addFix": "Lägg till {machine}",
    "rule.overlap.t": "Maskiner överlappar",
    "rule.overlap.d": "{a} och {b} går in i varandra över {area} m².",
    "rule.service.t": "Servicezon blockerad",
    "rule.service.d":
      "{other} står i servicezonen för {machine}. Underhåll blir svårt att komma åt.",
    "rule.clearance.t": "Maskinzonen är inkräktad",
    "rule.clearance.d":
      "{other} står innanför maskinzonen kring {machine}. Det fria utrymmet runt maskinen måste hållas.",
    "rule.clearanceObj.d": "{obj} går in i maskinzonen kring {machine}.",
    "rule.safety.t": "Skyddszon ligger i truckgatan",
    "rule.safety.d":
      "Skyddszonen kring {machine} skär {aisle}. Trucken kan inte passera en aktiv skyddszon.",
    "rule.aisleOut.t": "Truckgatan ligger utanför hallen",
    "rule.aisleOut.d": "{aisle} sträcker sig utanför hallens {l} × {w} m.",
    "rule.aisleNarrow.t": "Truckgatan är smal",
    "rule.aisleNarrow.d":
      "{aisle} är {w} m på sitt smalaste ställe. En motviktstruck med paket behöver normalt minst {min} m.",
    "rule.noAisle.t": "Ingen truckgata eller hämtzon",
    "rule.noAisle.d":
      "Rita ut var trucken kör och hämtar färdiga paket. Utan den kan varken utrymme eller åtkomst kontrolleras.",
    "rule.auxAisle.t": "{machine} står i truckgatan",
    "rule.auxAisle.d": "{machine} står i {aisle}. Trucken kan inte passera.",
    "rule.magazine.t": "Magasinet nås inte utan att passera maskinerna",
    "rule.magazine.d":
      "Trucken måste passera {blocking} för att fylla {magazine}.",
    "rule.aisleDoor.t": "Truckgatan når ingen port",
    "rule.aisleDoor.d":
      "{aisle} ansluter inte till någon av hallens portar. Kontrollera hur trucken tar sig in och ut.",
    "rule.capacity.t": "Kapaciteten understiger målet",
    "rule.capacity.d":
      "{machine} klarar {has} paket/h men linjen är dimensionerad för {target} paket/h.",
    "rule.package.t": "Paketet passar inte maskinen",
    "rule.package.d":
      "Paketets {label} {value} m ligger utanför {machine}: {min}–{max} m.",
    "rule.portWidth.t": "Porten täcker inte hela virkesbreddsintervallet",
    "rule.portWidth.d":
      "Port {port} på {machine} tar {portMin}–{portMax} m, men linjen ska köra {prodMin}–{prodMax} m.",
    "rule.weight.t": "Paketet är för tungt",
    "rule.weight.d": "{kg} kg överstiger {machine}s max {max} kg.",
    "rule.outsideHall.t": "Maskinen hamnar utanför hallen",
    "rule.outsideHall.d": "{machine} ligger utanför hallens {l} × {w} m.",
    "rule.tooTall.t": "Maskinen är högre än hallen",
    "rule.tooTall.d": "{machine} är {h} m hög, fri höjd är {clear} m.",
    "rule.hitWall.t": "Maskinen krockar med en vägg",
    "rule.hitNogo.t": "Maskinen står i en no-go-zon",
    "rule.hitObj.d": "{machine} överlappar {obj}.",
    "rule.inAisle.t": "Maskinen står i truckgatan",
    "rule.inAisle.d":
      "{machine} ligger i {aisle}. Flytta maskinen eller rita om zonen.",
    "rule.requires.t": "Maskin saknas i linjen",
    "rule.requires.d": "{machine} kräver {needs} för att fungera.",
    "rule.conflict.t": "Maskinerna kan inte kombineras",
    "rule.conflict.d": "{machine} kan inte kombineras med {other}.",
    "rule.unknown.t": "Maskinen finns inte i biblioteket",
    "rule.unknown.d": "{machine}: {reason}",
    "rule.reasonMissing": "Maskinen finns inte i biblioteket.",
    "product.length": "längd",
    "product.width": "bredd",
    "product.height": "höjd",
    "fallback.withFixes":
      "Assistenten körs utan API-nyckel, så det här är regelmotorns egna åtgärdsförslag — inte en AI-analys. Layouten har {errors} fel och {warnings} varningar.",
    "fallback.clean":
      "Assistenten körs utan API-nyckel. Regelmotorn hittar inga problem i den här layouten.",
    "fallback.noFixes":
      "Assistenten körs utan API-nyckel. Regelmotorn hittar {errors} fel och {warnings} varningar, men inget av dem har ett automatiskt åtgärdsförslag.",

    /* Guide, tips och start- och slutpunkter */
    "tip.select.title": "Markera och flytta",
    "tip.select.body":
      "Klicka på något för att se och ändra det, och dra för att flytta. Skift-klick markerar flera, en ruta dragen över golvet ringar in, och dubbelklick på en maskin markerar hela linjen – sedan flyttas allt i ett drag. Maskiner snäpper mot varandras portar och kanter; håll Alt för att bara följa rastret. Zoner och objekt ändras med handtagen i hörnen, rullbanor med handtaget i änden.",
    "tip.select.hint":
      "Klicka för att markera, skift-klick för flera, dra en ruta för att ringa in. Dubbelklick på en maskin markerar hela linjen.",
    "tip.wall.title": "Rita vägg",
    "tip.wall.body":
      "Mellanväggar och innerväggar. Dra åt det håll väggen går — den blir rak av sig själv och fäster i väggarna intill. Hallens ytterväggar finns redan.",
    "tip.wall.hint":
      "Dra från ena änden till den andra. Väggen rätas och fäster i väggarna intill.",
    "tip.door.title": "Rita port",
    "tip.door.body":
      "Där trucken kör in och ut. Dra längs en vägg eller hallens kant — porten sätts in i väggen, och avståndet till närmaste vägg på båda sidor visas medan du drar.",
    "tip.door.hint":
      "Dra längs en vägg eller hallens kant. Avståndet till väggen på båda sidor visas medan du drar.",
    "tip.zone.title": "Rita en zon",
    "tip.zone.body":
      "En yta du markerar i hallen. Vilken sort den är väljer du i panelen — truckzon, spärrad yta, lageryta, operatörsplats, serviceyta, elcentral, fundament eller en egen.",
    "tip.zone.hint": "Dra en rektangel där zonen ska ligga.",

    "tip.measure.title": "Mät avstånd",
    "tip.measure.body":
      "Dra mellan två punkter för att se avståndet. Änden fäster i hörn i hallen, väggar, portar och maskiner, och linjen låses till 0, 45 och 90 grader när den ligger nära. Släpp, skriv gärna vad som mäts och välj Spara mått, så ligger måttet kvar på ritningen.",
    "tip.measure.hint":
      "Dra mellan två punkter. Änden fäster i hörn, och en fyrkant visar när den gör det. Linjen låses till 0, 45 och 90 grader; håll Skift för att alltid låsa. När du släpper kan du skriva en kommentar och välja Spara mått eller Ta bort.",
    "tip.zones.body":
      "Visar de streckade ytorna runt maskinerna: fritt utrymme, serviceytor och skyddszoner som måste hållas fria. En förklaring visas i planens nedre vänstra hörn.",
    "cad.hallResize.title": "Ändra hallens yta",
    "cad.hallResize.body":
      "Dra i kanten eller hörnet. Måttet visas medan du drar, och allt kan också skrivas in exakt under Hall och zoner.",
    "cad.drawn.wall":
      "Dra för att flytta. Markera för att ändra längd, höjd eller ta bort.",
    "cad.drawn.door":
      "Dra längs väggen för att flytta porten — avståndet till väggarna på båda sidor visas medan du drar.",
    "cad.drawn.truck":
      "Truckens yta. Maskiner hålls borta härifrån. Dra för att flytta.",
    "cad.drawn.nogo":
      "Här får inget stå. Regelverket varnar om en maskin hamnar här. Dra för att flytta.",
    "guide.kicker": "Kom igång",
    "guide.progress": "{done} av {total} steg klara",
    "guide.close": "Stäng",
    "guide.closeTip":
      "Guiden kan öppnas igen med knappen Kom igång nere till vänster.",
    "guide.openTip": "Visa stegen för att rita lokalen och bygga anläggningen.",
    "guide.next": "Nästa",
    "guide.nextStep": "Nästa steg: {title}",
    "guide.hall.title": "Ställ in hallens yta",
    "guide.hall.why":
      "Allt annat mäts mot lokalen: var väggarna går, var maskinerna får stå och om trucken kommer runt.",
    "guide.hall.drag":
      "Eller dra i hallens högra kant, nederkant eller hörn direkt i ritningen.",
    "guide.hall.ok": "Måtten stämmer",
    "guide.doors.title": "Rita in portarna",
    "guide.doors.why":
      "Portarna är där trucken kör in och ut. De styr var paketen kan komma in och lämnas.",
    "guide.doors.body":
      "Dra längs hallens kant eller en vägg. Avståndet till närmaste vägg på båda sidor visas medan du drar, och när du flyttar porten efteråt.",
    "guide.doors.none": "Inga portar",
    "guide.zones.title": "Markera no-go- och truckzoner",
    "guide.zones.why":
      "Pelare, trappor och elcentraler får inte byggas över, och trucken behöver sin gata. Regelverket kontrollerar båda.",
    "guide.zones.pickup": "+ Hämtzon",
    "guide.zones.pickupTip":
      "Lägger en hämtzon vid anläggningens utlastning, på den sida trucken hämtar från. Flytta eller ändra den efteråt.",
    "guide.zones.none": "Behövs inte",
    "guide.points.title": "Markera start och slut",
    "guide.points.why":
      "Var paketen kommer in och var de ska ut. Nya maskiner läggs vid startpunkten.",
    "guide.points.body":
      "Dra START i ritningen och skriv varför den ligger där. Finns flera tänkbara lägen, lägg till fler punkter med en rad om varför.",
    "guide.points.ok": "Räcker så",
    "guide.machines.title": "Dra in maskiner",
    "guide.machines.why":
      "Maskinerna står där du ställer dem. Dra dem ur katalogen till vänster, eller klicka så läggs de vid startpunkten.",
    "guide.quote.title": "Ta fram offertunderlaget",
    "guide.quote.why":
      "Pris, ritning och maskinlista i ett dokument som går att dela.",
    "guide.quote.go": "Sammanställ offertunderlag",
    "rail.tools": "Verktyg",
    "rail.layers": "Visa",
    "rail.zones": "Maskinzoner",
    "rail.flow": "Flödesriktning",
    "cad.flow": "Visa flödesriktning",
    "tip.flow.body":
      "En pil genom varje maskin, från ingången till utgången, så att du ser åt vilket håll paketen går genom linjen. Tangent P.",
    "tool.object": "Objekt",
    "tip.object.title": "Ställ ut objekt",
    "tip.object.body":
      "Truckar, personal, arbetsbänkar, pelare, pallställ och maskiner som redan står i hallen. Klicka för att ställa ut ett objekt i sin vanliga storlek, eller dra för att ge det egna mått. Objekten kommer inte med i offertens maskinlista.",
    "tip.object.hint":
      "Klicka för att ställa ut, dra för egna mått. Verktyget står kvar tills du trycker Esc.",
    "object.truck": "Truck",
    "object.truck.hint":
      "En motviktstruck med gafflar, 3,6 × 1,3 m. Visar var trucken arbetar; den spärrar inte ytan.",
    "object.person": "Personal",
    "object.person.hint":
      "En operatör eller annan personal. Visar var människor står och rör sig; den spärrar inte ytan.",
    "object.bench": "Arbetsbänk",
    "object.bench.hint":
      "En arbetsbänk eller ett bord, 2,0 × 0,8 m. En maskin kan inte stå där bänken står.",
    "object.pillar": "Pelare",
    "object.pillar.hint":
      "En pelare i hallens stomme, 0,5 × 0,5 m. Klicka i varje pelarläge. En maskin kan inte stå i en pelare.",
    "object.rack": "Pallställ",
    "object.rack.hint":
      "Ett pallställ eller annan lagerställning, 2,7 × 1,1 m. En maskin kan inte stå i ställningen.",
    "object.existing": "Befintlig maskin",
    "object.existing.hint":
      "En maskin eller utrustning som redan står i hallen och ska stå kvar. Dra upp den i sina mått och döp den i panelen. Nya maskiner får inte placeras i den.",
    "zone.outside": "Utanför lokalen",
    "zone.outside.hint":
      "En del av rektangeln som inte är golv: så ritas en L- eller U-formad hall. Inga maskiner får stå här.",
    "zone.angled": "Vinklad vägg",
    "zone.angled.hint":
      "Ett avskuret hörn: ytan utanför en sned vägg. Dra en ruta i hörnet; diagonalen blir väggen. Vrid med R om fel hörn blev snett.",
    "cad.drawn.zone":
      "Dra för att flytta. Markera för att ändra sort, mått eller ta bort.",
    "cad.drawn.object":
      "Dra för att flytta. Markera för att ändra sort, mått eller ta bort.",
    "rule.hitObject.t": "Maskinen står i ett objekt",
    "rule.tooShort.t": "Maskinen är kortare än paketet",
    "rule.tooShort.d":
      "{machine} är {has} m lång, men paketen är {pkg} m och maskinen behöver vara minst {need} m. Välj ett längre utförande eller klicka på Anpassa längden efter paketet.",
    "inspector.objectKind": "Sorts objekt",
    "inspector.selectLine": "Markera hela linjen",
    "inspector.packageNeeds": "Paketet kräver",
    "inspector.fitPackage": "Anpassa längden efter paketet",
    "list.title": "Objekt i layouten",
    "list.machine": "Maskin",
    "list.kind.wall": "Vägg",
    "list.kind.door": "Port",
    "list.kind.zone": "Zon",
    "list.kind.object": "Objekt",
    "list.kind.dimension": "Mått",
    "list.machines": "Maskiner",
    "list.walls": "Väggar och portar",
    "list.zones": "Zoner",
    "list.objects": "Övriga objekt",
    "list.dimensions": "Mått",
    "list.selectAll": "Markera alla",
    "list.empty": "Inget i layouten än. Det du ritar och drar in hamnar här.",
    "list.doubleClick": "Dubbelklicka för att markera hela linjen",
    "list.hasError": "Har fel att rätta",
    "list.hasWarning": "Har varningar",
    "list.keys":
      "Skift-klick markerar flera. Dubbelklick på en maskin markerar hela linjen. Dra en ruta i planen för att ringa in.",
    "multi.title": "{count} markerade",
    "multi.help":
      "Dra i något av det markerade för att flytta allt på en gång, eller använd piltangenterna (skift för en meter). R vrider, Delete tar bort, Ctrl+D kopierar.",
    "multi.turnCcw": "Vrid moturs",
    "multi.turnCw": "Vrid medurs",
    "multi.duplicate": "Kopiera det markerade",
    "multi.remove": "Ta bort {count} objekt",
    "area.objects.title": "Pelare och befintligt",
    "nav.status.objects": "{count} objekt",
    "area.objects.kind": "Sorts objekt",
    "area.objects.why":
      "Det som står i hallen men inte är en ny maskin: pelare, pallställ, bänkar, maskiner som ska stå kvar — och truckar och personal, för att se hur de rör sig runt linjen.",
    "area.objects.how":
      "Klicka i planen för att ställa ut objektet, eller dra en ruta för egna mått. Verktyget står kvar så att du kan sätta ut flera pelare i rad.",
    "area.objects.list": "Utställda objekt",
    "area.objects.empty":
      "Inga objekt än. Välj en sort ovan och klicka i planen.",
    "area.underlay.title": "Planritning som underlag",
    "area.underlay.on": "Inlagd",
    "area.underlay.off": "Ingen",
    "area.underlay.why":
      "Lägg in en bild eller pdf av lokalens planritning under layouten. Då syns sneda väggar, pelare och befintliga maskiner direkt, och du ritar in det som ska kontrolleras ovanpå — en vinklad vägg, pelarna, det som står kvar.",
    "area.underlay.pick": "Välj planritning",
    "area.underlay.loading": "Läser in ritningen …",
    "area.underlay.error":
      "Filen gick inte att läsa. Använd en bild (png, jpg) eller en pdf.",
    "area.underlay.width": "Bredd",
    "area.underlay.scaleHelp":
      "Skala: ange hur bred ritningen är i verkligheten. Mät en känd vägg på ritningen med Mät-verktyget och justera bredden tills måttet stämmer.",
    "area.underlay.opacity": "Synlighet",
    "area.underlay.fit": "Lägg i hallens hörn",
    "area.underlay.private":
      "Ritningen sparas bara i din webbläsare. Den följer inte med delningslänken eller offerten.",
    "diag.titleShort": "Anmärkningar",
    "diag.dragHint":
      "Dra i rubriken för att flytta listan. Dubbelklicka för att fälla ihop.",
    "diag.resetPos": "Tillbaka till hörnet",
    "diag.collapse": "Fäll ihop",
    "diag.expand": "Fäll ut",
    "diag.errorsHead": "Fel – måste rättas ({count})",
    "diag.warningsHead": "Varningar – bör ses över ({count})",
    "diag.infoHead": "Information ({count})",
    "quote.pitsHint":
      "Maskiner som står nedsänkta i golvet, t.ex. lyftbord och vissa transportörer, kräver en gjuten grop i betongen. Antalet gropar påverkar grundarbetet i lokalen.",
    "legend.zones.title": "Maskinzoner",
    "legend.zones.clearance": "Fritt utrymme:",
    "legend.zones.clearance.d":
      "avstånd runt maskinen som ska hållas fritt från annan utrustning.",
    "legend.zones.service": "Serviceyta:",
    "legend.zones.service.d": "plats för underhåll, påfyllning och operatör.",
    "legend.zones.safety": "Skyddszon:",
    "legend.zones.safety.d": "ingen får vistas här när maskinen är i drift.",
    "legend.zones.pit": "Grop:",
    "legend.zones.pit.d": "maskinen står nedsänkt i golvet.",
    "legend.zones.toggle": "Dölj zonerna med G.",
    "ai.prompt.shorter": "Optimera layouten så att den blir kortare",
    "ai.prompt.warnings": "Varför får jag varningarna?",
    "ai.prompt.otherSide": "Vad händer om trucken kommer från andra hållet?",
    "ai.filePrompt.drawHall": "Rita upp lokalen efter den här ritningen",
    "ai.filePrompt.buildLine": "Bygg linjen efter det här flödet",
    "ai.filePrompt.describe": "Vad ser du på bilden?",
    "ai.serverStatus": "Servern svarade {status}.",
    "ai.offline": "Nätverket svarade inte.",
    "ai.unavailable":
      "Assistenten är tillfälligt otillgänglig. Verktyget fungerar utan den.",
    "ai.placeholder": "Fråga om placering, kapacitet eller pris…",
    "ai.filePlaceholder": "Vad ska jag göra med filen?",
    "ai.variantCount": "{count} förslag",
    "ai.title": "Assistent",
    "ai.noApiKey": "Ingen API-nyckel",
    "ai.queued":
      "Underlaget är inskickat. Du får besked uppe till vänster när förslaget står — rita vidare under tiden.",
    "ai.scaleUnverified":
      "Skalan är inte belagd: assistenten hittade inget mått på ritningen att skala efter, så hallens mått är en gissning. Skriv ett känt mått så räknar den om.",
    "ai.noAnswer": "Assistenten avslutade utan att skriva något svar.",
    "ai.noAnswerMaxRounds":
      "Assistenten avslutade utan att skriva något svar — den nådde taket på {rounds} arbetsrundor.",
    "ai.noTools": "Inga verktyg anropades.",
    "ai.thinking": "Tänker…",
    "ai.slowHint":
      "Underlag tar tid att läsa. Nästa gång kan du välja Bygg i bakgrunden och rita vidare under tiden.",
    "ai.attachLabel": "Bifoga ritning eller bild",
    "ai.attachTitle":
      "Bifoga ritning över lokalen eller bild på flödet (png, jpg, pdf)",
    "ai.reading": "Läser…",
    "ai.attach": "Bifoga",
    "ai.backgroundTitle":
      "Assistenten arbetar i bakgrunden och säger till när förslaget står",
    "ai.background": "Bygg i bakgrunden",
    "ai.send": "Skicka",
    "ai.previewing":
      "Förhandsgranskar “{name}”. Klicka Förhandsgranska igen för att gå tillbaka.",
    "ai.variant.unchanged": "Oförändrat ({value})",
    "ai.variant.length": "Längd {diff}",
    "ai.variant.capacity": "Kapacitet {diff}",
    "ai.variant.issues": "Anmärkningar {before} → {after}",
    "ai.variant.showing": "Visar",
    "ai.variant.preview": "Förhandsgranska",
    "ai.variant.apply": "Använd",
    "ai.tool.get_machine_library": "maskinbiblioteket",
    "ai.tool.get_current_layout": "layoutkontroll",
    "ai.tool.add_machine": "lägger till maskin",
    "ai.tool.remove_machine": "tar bort maskin",
    "ai.tool.set_hall": "hallmått",
    "ai.tool.estimate_price": "prisberäkning",
    "ai.tool.clear_line": "tömmer linjen",
    "ai.tool.draw_hall": "ritar upp lokalen",
    "ai.tool.propose_variant": "sparar förslag",
    "draftJob.offline":
      "Nätverket svarade inte. Prova igen, eller rita för hand så länge.",
    "draftJob.kicker": "Innan du börjar",
    "draftJob.title": "Har du en ritning eller en skiss?",
    "draftJob.intro":
      "Ladda upp en ritning över lokalen eller en bild på tänkt flöde, så bygger assistenten ett förslag åt dig. Det tar några minuter och sker i bakgrunden — du kan rita och lägga till maskiner under tiden, och får besked här i verktyget när förslaget står.",
    "draftJob.chooseLabel": "Välj ritning eller bild",
    "draftJob.addMore": "Lägg till fler",
    "draftJob.chooseFiles": "Välj filer",
    "draftJob.fileHint": "png, jpg eller pdf, max {max} filer",
    "draftJob.noteLabel": "Vad ska anläggningen göra? (frivilligt)",
    "draftJob.notePlaceholder":
      "T.ex. 18 paket i timmen, truckströläggning, hallen är 48 m lång.",
    "draftJob.scaleHint":
      "Skriv gärna ett känt mått. Utan skala kan en ritning inte mätas, och då säger assistenten till i stället för att gissa.",
    "draftJob.send": "Skicka in och börja rita",
    "draftJob.skip": "Nej tack — jag ritar själv",
    "draftJob.tool.get_machine_library": "läste maskinbiblioteket",
    "draftJob.tool.get_current_layout": "kontrollerade layouten",
    "draftJob.tool.add_machine": "lade till maskin",
    "draftJob.tool.remove_machine": "tog bort maskin",
    "draftJob.tool.set_hall": "satte hallens mått",
    "draftJob.tool.clear_line": "tömde linjen",
    "draftJob.tool.draw_hall": "ritade upp lokalen",
    "draftJob.tool.estimate_price": "räknade pris",
    "draftJob.tool.propose_variant": "sparade förslag",
    "draftJob.building": "Assistenten bygger ditt förslag",
    "draftJob.progress": "{step} sedan {since}, totalt {total}",
    "draftJob.timeHint":
      "Modellen tänker mellan stegen — det är oftast där tiden går. Admin ser hela tidsuppdelningen under Assistent.",
    "draftJob.failed": "Förslaget blev inte klart",
    "draftJob.notFinishedSentence": "Assistenten kom inte i mål.",
    "draftJob.ready": "Ditt förslag är klart",
    "draftJob.notFinished": "Assistenten kom inte i mål",
    "draftJob.scaleUnverified":
      "Skalan är inte belagd. Assistenten hittade inget mått att skala ritningen efter, så hallens mått är en gissning — mät i verkligheten innan du går vidare.",
    "draftJob.noProposal":
      "Inget förslag sparades. Texten ovan är vad assistenten svarade; nedan står vad den gjorde.",
    "draftJob.apply": "Använd förslaget",
    "draftJob.dismiss": "Klart — ta bort",
    "draftJob.builtBy": "Byggt av {model}.",
    "draftJob.builtByRounds": "Byggt av {model} på {rounds} rundor.",
    "draftJob.undoHint": "Du kan ångra med Ctrl+Z om du använder ett förslag.",
    "draftJob.rounds": "{rounds} arbetsrundor",
    "draftJob.maxRounds": "nådde taket och hann inte bli klar",
    "draftJob.noTools":
      "Inga verktyg anropades. Modellen läste förmodligen aldrig underlaget.",
    "draftJob.toolErrors":
      "Felen ovan kommer från verktygen, inte från modellen: de säger vad den försökte göra som inte gick.",
    "draftJob.summary.machines": "{count} maskiner",
    "draftJob.summary.line": "linje {length} m",
    "draftJob.summary.hall": "hall {length} × {width} m",
    "draftJob.summary.walls": "{count} väggar",
    "draftJob.summary.doors": "{count} portar",
    "history.copyPrompt": "Kopiera historiken:",
    "history.count": "{count} händelser",
    "history.empty":
      "Inget har hänt i projektet än. Allt du gör härifrån hamnar i listan: uppladdade ritningar, frågor till assistenten, ändringar i linjen.",
    "history.hide": "Dölj",
    "history.show": "Visa",
    "history.copied": "Kopierat",
    "history.copy": "Kopiera som text",
    "history.confirmClear": "Ja, töm historiken",
    "history.clear": "Töm",
    "history.storageNote":
      "Historiken ligger i den här webbläsaren och följer med när du sparar förslaget.",
    "machineImages.productPage": "Produktsida",
    "machineImages.datasheet": "Datablad",
    "proposal.logIn": "Logga in för att spara förslag.",
    "proposal.fetchFailed": "Kunde inte hämta dina förslag.",
    "proposal.serverStatus": "Servern svarade {status}.",
    "proposal.saved": "Sparat.",
    "proposal.savedTemporary":
      "Sparat för den här serverinstansen. {reason} Det försvinner vid omstart.",
    "proposal.offline": "Nätverket svarade inte.",
    "proposal.openFailed": "Förslaget gick inte att öppna.",
    "proposal.saveAs": "Spara det här förslaget som",
    "proposal.saving": "Sparar…",
    "proposal.save": "Spara",
    "proposal.nameHint":
      "Underlag {reference}. Sparar du med ett namn som redan finns läggs det till som ett nytt förslag — namnet är en etikett, inte en nyckel.",
    "proposal.empty": "Inga sparade förslag än.",
    "proposal.open": "Öppna",
    "share.loaded.title": "Delad konfiguration öppnad.",
    "share.loaded.body":
      "Underlag {reference}. Ändringar du gör här påverkar inte avsändarens version — dela en ny länk om du vill skicka tillbaka dem.",
    "share.loaded.previousDraft":
      "Ditt tidigare utkast finns kvar och går att hämta tillbaka.",
    "share.unreadable.title": "Länken gick inte att läsa.",
    "share.unreadable.body":
      "Den är troligen avhuggen på vägen — e-postklienter bryter långa länkar. Be avsändaren skicka den igen, gärna som klickbar länk och inte som text.",
    "share.outdated.title":
      "Länken innehåller en konfiguration som inte gäller längre.",
    "share.outdated.body":
      "Den är gjord i en äldre version av konfiguratorn. Be avsändaren öppna sin konfiguration och dela en ny länk.",
    "share.restore": "Mitt tidigare utkast",
    "model.noModels":
      "Inga maskinmodeller inlagda ännu – visar fotavtryck. Kör scripts/step-to-glb.mjs och peka ut GLB:n i admin.",
    "model.withModels": "{count} av {total} maskiner har modell.",
    "model.mismatchRow":
      "{machine}: modellen är {model} m men biblioteket säger {library} m",
    "model.missingTitle": "Modellfilen gick inte att hämta",
    "model.missingBody":
      "Maskinen ritas som sitt fotavtryck så länge. Vanligaste orsaken är att servern saknar DATABASE_URL – då ligger uppladdade modeller bara i minnet och försvinner när instansen startar om.",
    "model.mismatchTitle": "Modell och mått skiljer sig",
    "model.mismatchBody":
      "Modellen visas i sin verkliga storlek – den är måttriktig ur STEP-filen, så det är maskindatan som behöver rättas. Ladda upp filen igen i admin, så tas måtten därifrån.",
    "inspector.length": "Längd, m",
    "inspector.lengthLess": "En halvmeter kortare",
    "inspector.lengthMore": "En halvmeter längre",
    "inspector.lengthRange":
      "Ställbar {min}–{max} m. Dra också i handtaget i planen.",
    "cad.lengthHandle": "Dra för att ändra längden",
    "cad.snapHint":
      "Maskiner snäpper mot varandras portar och kanter. Håll Alt för att bara följa rastret.",
    "area.zones.draw": "Rita in zon",
    "area.zones.drawing": "Ritar – klicka för att sluta",
    "area.zones.drawHelp":
      "Dra en ruta i planen. Verktyget står kvar med samma sort tills du trycker Esc. Ändra en zon i efterhand genom att dra i hörnen.",
    "cad.resizeHandle": "Dra i hörnet för att ändra storlek",
    "rule.capacityPending.t": "Kapaciteten jämförs när du angett den",
    "rule.capacityPending.d":
      "Målet står på förvalet {target} paket/h. Ange paket och kapacitet i steg 2, så jämförs maskinernas kapacitet mot ditt eget mål.",
    "rule.capacity.fixParam":
      "Lösning: ställ in {param} till {target} under maskinens inställningar.",
    "rule.capacity.fixParallel":
      "Lösning: med {count} st {machine} bredvid varandra nås målet, eller kontakta INKAB om en snabbare modell.",
    "rule.capacity.fixParamButton": "Ställ in takten till {target} paket/h",
    "library.title": "Bibliotek",
    "library.all": "Alla maskiner",
    "library.objects": "Övriga objekt",
    "library.zones": "Zoner",
    "library.hide": "Dölj biblioteket",
    "library.show": "Visa biblioteket",
    "library.drawInPlan": "Dra en ruta i planen",
    "library.dragHint":
      "Dra in i planen, eller klicka för att lägga på ledig yta.",
    "area.machines.inBar":
      "Maskinbiblioteket ({count} maskiner) finns i menyn överst. Dra in maskinerna i planen; här ställer du in den som är markerad.",
    "category.infeed": "Inmatning",
    "category.stacking": "Paketläggning",
    "category.stickers": "Ströläggning",
    "category.transport": "Transportörer",
    "category.processing": "Lyftar och pressar",
    "category.finishing": "Emballering",
    "category.outfeed": "Utlastning",
    "category.control": "Styrning",
    "tour.title": "Guidad introduktion",
    "tour.button": "Guide",
    "tour.restart": "Starta den guidade introduktionen igen",
    "tour.progress": "Guide, {n} av {total}",
    "tour.skip": "Hoppa över guiden",
    "tour.back": "Tillbaka",
    "tour.next": "Nästa",
    "tour.finish": "Börja rita",
    "tour.welcome.t": "Välkommen till INKAB:s layoutkonfigurator",
    "tour.welcome.d":
      "På några minuter visar vi var allt finns. Du kan hoppa över guiden och starta den igen med knappen Guide i toppraden.",
    "tour.steps.t": "Fyra steg",
    "tour.steps.d":
      "Lokalen, paket och kapacitet, anläggningen och offertunderlaget. Klicka på ett steg för att gå dit; en bock visar att det är klart.",
    "tour.panel.t": "Inställningar för steget",
    "tour.panel.d":
      "Här står vad du gör i steget, i den blå rutan överst. Markerar du en maskin eller ett objekt visas dess inställningar här i stället.",
    "tour.library.t": "Biblioteket",
    "tour.library.d":
      "Maskiner, övriga objekt och zoner. Dra en maskin in i planen, eller klicka för att lägga den på ledig yta. Delmaskiner, som ströfacksmagasinet, följer med automatiskt.",
    "tour.canvas.t": "Planen",
    "tour.canvas.d":
      "Dra maskinerna dit de ska stå; de snäpper mot varandra. Skift-klick markerar flera, en ruta över golvet ringar in, dubbelklick markerar hela linjen. Ctrl+Z ångrar ett helt drag.",
    "tour.tools.t": "Verktyg",
    "tour.tools.d":
      "Rita väggar, portar och zoner, ställ ut pelare och truckar, och mät avstånd. Kortkommandot står på varje knapp; Esc går tillbaka till Markera.",
    "tour.objects.t": "Allt i layouten",
    "tour.objects.d":
      "En lista över maskiner, väggar, zoner och objekt. Klicka för att markera; en röd cirkel är ett fel, en gul triangel en varning.",
    "tour.status.t": "Mått, kapacitet och anmärkningar",
    "tour.status.d":
      "Anläggningens mått och kapacitet. Fel (röda) måste rättas, varningar (gula) bör ses över – klicka för att se listan och lösningsförslag.",
    "tour.done.t": "Klart att börja",
    "tour.done.d":
      "Börja med lokalen: hallens mått, portar och det som redan står där. Starta guiden igen när du vill med Guide i toppraden.",
    "legend.zones.question": "Vad betyder de streckade ytorna?",
    "app.loading": "Laddar…",
    "diag.codeHint": "Regel {code} – uppge koden om du kontaktar INKAB.",
    "quote.issueTimes": "{count} ställen",
    "rule.short.R-103": "Krock",
    "rule.short.R-104": "Service blockerad",
    "rule.short.R-105": "Skyddszon i truckgata",
    "rule.short.R-106": "För nära",
    "rule.short.R-107": "Okänd maskin",
    "rule.short.R-201": "Truckgata",
    "rule.short.R-203": "I truckgatan",
    "rule.short.R-204": "Magasinets åtkomst",
    "rule.short.R-205": "Truckgata saknas",
    "rule.short.R-207": "Truckgata utan port",
    "rule.short.R-301": "Kapacitet",
    "rule.short.R-302": "Paketmått",
    "rule.short.R-303": "För tungt",
    "rule.short.R-304": "Virkesbredd",
    "rule.short.R-305": "För kort",
    "rule.short.R-401": "Utanför hallen",
    "rule.short.R-402": "För hög",
    "rule.short.R-403": "Vägg eller spärr",
    "rule.short.R-404": "I truckgatan",
    "rule.short.R-405": "Står i objekt",
    "rule.short.R-501": "Maskin saknas",
    "rule.short.R-602": "Fel håll",
    "area.product.limitedBy": "Begränsas av {name}, {count} pkt/h.",
    "area.product.meets": "Linjen klarar målet.",
    "area.product.today": "Linjen klarar i dag",
    "library.add": "Lägg till",
    "library.searchShort": "Sök",
    "model.loadingFigure": "Bygger 3D-modellen",
    "nav.done": "Klart",
    "top.home": "Startsida",
    "start.title": "Planera paketlinjen i er egen hall",
    "start.lead":
      "Rita lokalen, ange paketet och placera maskinerna. Du får ritning, 3D-modell och ett offertunderlag som vi räknar på.",
    "start.new": "Starta nytt projekt",
    "start.fromTemplate": "Utgå från en standardlayout",
    "start.noAccount":
      "Inget konto behövs för att rita. Logga in när du vill spara eller skicka.",
    "start.anim.label":
      "En paketlinje byggs upp i en hall: maskinerna placeras en i taget och paketen börjar gå",
    "start.anim.caption": "Truckströläggning, enkel: från tom hall till flöde",
    "start.anim.replay": "Spela igen",
    "start.steps.title": "Fyra steg från tom hall till offertunderlag",
    "start.step1.title": "Lokalen",
    "start.step1.body":
      "Väggar, portar, pelare och zoner. Ladda upp en planritning som underlag, även med vinklade väggar.",
    "start.step2.title": "Paket och kapacitet",
    "start.step2.body":
      "Paketets mått och vikt, virkesbredd och hur många paket i timmen linjen ska klara.",
    "start.step3.title": "Anläggningen",
    "start.step3.body":
      "Placera maskiner ur biblioteket. Regelverket kontrollerar krockar, truckgångar och kapacitet medan du ritar.",
    "start.step4.title": "Offertunderlag",
    "start.step4.body":
      "Pris per maskin, ritning och 3D-vy. Dela med kollegor eller skicka till INKAB.",
    "start.slow.label": "Paket som åker på ett transportband genom en grind",
    "start.slow.caption":
      "Linjen går aldrig fortare än sin långsammaste maskin. Håll pekaren över bandet.",
    "start.continue.title": "Fortsätt där du slutade",
    "start.continue.untitled": "Namnlöst projekt",
    "start.continue.meta": "Hall {hall}, {count} maskiner",
    "start.continue.empty": "Inget påbörjat projekt i den här webbläsaren än.",
    "start.continue.saved":
      "Ritningen sparas automatiskt i webbläsaren. Logga in för att spara den i ditt konto.",
    "start.library.title": "Maskinbiblioteket",
    "start.library.lead":
      "{count} maskiner i {categories} kategorier, alla med mått, kapacitet och regler för placering.",
    "start.library.categories": "Kategorier",
    "start.footer": "INKAB, maskiner för paket- och virkeshantering",
    "start.footer.call": "Frågor om en layout? Ring",
    "cad.hallTitle": "Hall {length} × {width} m, fri höjd {height} m",
    "tour.dontShow": "Visa inte guiden automatiskt vid nya projekt",
    "start.demo.label":
      "Demoanläggningen byggs upp: hallen, portarna och zonerna ritas, maskinerna placeras en i taget och måtten läggs ut",
    "start.demo.hall": "Hallen ritas, {size}",
    "start.demo.zones": "Portar och zoner: {doors} portar, {zones} zoner",
    "start.demo.machine": "Maskin {n} av {total}: {name}",
    "start.demo.dims": "Måtten läggs ut",
    "start.demo.done":
      "Klart: {machines} maskiner, {doors} portar, {zones} zoner",
    "start.demo.open": "Öppna demon",
    "newProject.button": "Nytt projekt",
    "newProject.empty": "Tom hall",
    "newProject.empty.hint": "Börja om från en tom hall med standardmått.",
    "newProject.template": "Från en standardlayout",
    "newProject.template.hint":
      "Välj en färdig linje eller demoanläggningen på startsidan.",
    "newProject.safe": "Det du har öppet sparas och kan tas tillbaka.",
    "newProject.started": "Nytt projekt startat.",
    "newProject.previousSaved": "”{name}” är sparat och kan tas tillbaka.",
    "hallShape.title": "Hallens form",
    "hallShape.rect": "Rektangulär hall",
    "hallShape.rect.short": "Rektangel",
    "hallShape.L": "L-formad hall",
    "hallShape.L.short": "L",
    "hallShape.U": "U-formad hall",
    "hallShape.U.short": "U",
    "hallShape.T": "T-formad hall",
    "hallShape.T.short": "T",
    "hallShape.chamfer": "Hall med ett avfasat hörn",
    "hallShape.chamfer.short": "Avfasad",
    "hallShape.a": "Urtag längd m",
    "hallShape.b": "Urtag bredd m",
    "hallShape.turn": "Vrid",
    "hallShape.turnHint": "Flytta urtaget till nästa hörn eller sida",
    "hallShape.help":
      "Urtaget följer med när hallens mått ändras. Dra i den grå ytan i planen för att finjustera.",
    "hallShape.rectHelp":
      "Välj L, U eller T för en hall som inte är rektangulär, eller avfasad för en vinklad vägg i ett hörn.",
    "rail.compact": "Bara ikoner",
    "rail.expand": "Visa namnen",
    "check.title": "Kontroll innan du skickar",
    "check.hall": "Hallen: {l} × {w} m",
    "check.product": "Paket: {l} m, {rate} pkt/h",
    "check.machines": "{count} maskiner i linjen",
    "check.noMachines": "Inga maskiner i linjen",
    "check.errors": "{count} fel i layouten",
    "check.noErrors": "Inga fel i layouten",
    "check.change": "Ändra",
    "check.add": "Lägg till",
    "check.show": "Visa",
    "check.warnings":
      "{count} varningar följer med. De hindrar inte att du skickar; säljaren tittar på dem.",
    "quote.request": "Begär offert",
    "quote.update": "Skicka uppdatering",
    "quote.fixFirst": "Rätta felen först",
    "quote.addFirst": "Lägg till en maskin först",
    "quote.viewSheet": "Visa offertunderlaget",
    "quote.sentNote":
      "Skickad {date}, referens {reference}. Ändrar du något kan du skicka en uppdatering.",
    "submit.needNoErrors": "en layout utan fel",
    "submit.attached":
      "Skickas med automatiskt: planritningen, maskinlistan med {machines} maskiner, zonerna och dina anteckningar. Säljaren öppnar samma ritning som du ser.",
    "submit.updateTitle": "Skicka uppdatering",
    "submit.thanksTitle": "Tack, vi har fått ditt underlag",
    "submit.refLine": "Referens ",
    "submit.step.received": "Mottaget",
    "submit.step.review": "En säljare går igenom ritningen",
    "submit.step.reviewHint": "Vi hör av oss om något är oklart.",
    "submit.step.offer": "Du får ett prisförslag per e-post",
    "submit.step.offerHint":
      "Projektet ligger kvar här. Ändra och skicka en uppdatering när du vill.",
    "submit.cancel": "Avbryt",
  },

  en: {
    "top.project": "Project",
    "top.projectName": "Project name",
    "top.questions": "Questions",
    "top.undo": "Undo (Ctrl+Z)",
    "top.redo": "Redo (Ctrl+Shift+Z)",
    "top.view": "View",
    "top.view.plan": "Plan",
    "top.view.model": "Model",
    "top.language": "Language",
    "top.history": "History",
    "top.historyTitle":
      "What has happened in this project: documents, questions, changes",
    "top.admin": "Admin",
    "top.myProposals": "My proposals",
    "top.logIn": "Log in",
    "top.logOut": "Log out",
    "role.customer": "Customer",
    "role.sales": "Sales",
    "role.admin": "Admin",

    "onboarding.kicker": "A digital feasibility study in 15 minutes",
    "onboarding.title": "Build your plant",
    "onboarding.lead":
      "Drag in the machines you want, place them where they belong and watch the plant take shape in plan view and 3D. The dimensions are the machines' own and are checked against a rule set. No account needed to build.",
    "onboarding.template.title": "Start from a template",
    "onboarding.template.body":
      "Four common package handling lines to start from and adapt.",
    "onboarding.template.meta": "Fastest",
    "onboarding.scratch.title": "Build from scratch",
    "onboarding.scratch.body":
      "Empty canvas, full control over machines and order.",
    "onboarding.scratch.meta": "If you know what you want",
    "onboarding.templates": "Templates",
    "onboarding.machineCount": "{count} machines",
    "onboarding.continue": "Continue to the configurator",
    "onboarding.disclaimer":
      "Prototype with placeholder machine data. Prices are invented.",

    "sidebar.machines": "Machines",
    "sidebar.search": "Search machines…",
    "sidebar.addHint":
      "Drag a machine where it belongs, or click to drop it on free floor.",
    "sidebar.line": "The line",
    "sidebar.count": "{count}",
    "sidebar.flow": "Flow",
    "sidebar.flowHint":
      "Machines stand where you put them. The arrows in the drawing show which way each machine takes packages in and hands them on — they connect nothing, they only tell you what the machine can do.",

    "cad.plan": "Plan view",
    "cad.zones": "Show zones",
    "cad.snap": "snap {mm} mm",
    "cad.turn": "Turn 90° (hold shift for the other way, or press R)",
    "cad.fit": "Fit to view",

    "inspector.title": "Inspector",
    "inspector.collapse": "Collapse ›",
    "inspector.rotation": "Rotation",
    "inspector.turnCw": "Turn 90° clockwise (R)",
    "inspector.turnCcw": "Turn 90° anticlockwise (shift + R)",
    "inspector.mirror": "Mirror the machine",
    "inspector.note": "Note",
    "inspector.notePlaceholder":
      "E.g. existing machine being relocated, or something the supplier needs to know.",
    "inspector.noteHint":
      "Carried over to the quotation. Affects neither dimensions nor price.",
    "inspector.price": "Price",
    "inspector.priceOnRequest": "On request from INKAB",
    "inspector.priceOnRequestHint": "Contact us for a quotation on the plant.",
    "inspector.options": "Options",
    "inspector.variants": "Versions",
    "inspector.nudge": "Nudge",
    "inspector.remove": "Remove from the line",
    "inspector.empty": "Select a machine or a drawn object.",

    "status.size": "Size",
    "status.area": "Floor area",
    "status.capacity": "Capacity",
    "status.bottleneck": "Bottleneck: {name}",
    "status.listPrice": "List price",
    "status.priceRange": "Price range",
    "status.noIssues": "No findings",
    "status.errors": "{count} errors",
    "status.warnings": "{count} warnings",
    "status.errorsAndWarnings": "{errors} errors, {warnings} warn.",

    "sidebar.hall": "Hall and zones",
    "sidebar.length": "Length",
    "sidebar.width": "Width",
    "sidebar.height": "Height",
    "sidebar.tools": "Drawing tools",
    "sidebar.drawHint":
      "Drag machines, zones and walls in the view. Snap {mm} mm. Turn with R, or with the handle beside the selected object.",
    "sidebar.noMatch": "No machine matches the search.",
    "sidebar.lineEmpty": "The line is empty. Add a machine above.",
    "sidebar.product": "The package",
    "sidebar.packageLength": "Package length",
    "sidebar.widthMin": "Minimum timber width",
    "sidebar.widthMax": "Maximum timber width",
    "sidebar.target": "Target capacity",
    "sidebar.quote": "Quotation",
    "sidebar.share": "Copy share link",
    "sidebar.shareCopied": "Link copied",
    "sidebar.shareLong":
      "The link came out long. Send it as a clickable link — some email clients break long addresses, and then it will not open.",
    "sidebar.shareCopy": "Copy the link:",
    "tool.select": "Select",
    "tool.wall": "Wall",
    "tool.door": "Door",
    "tool.zone": "Zone",

    "sidebar.addZone": "Add {zone}",
    "sidebar.drawnCount": "{count} drawn objects",
    "sidebar.clear": "Clear",
    "common.remove": "Remove",
    "zone.truck": "Forklift aisle",
    "zone.truck.hint":
      "Drag a rectangle where the forklift drives or collects. The area is kept clear, and the rules treat it as a forklift aisle.",
    "zone.nogo": "No-go area",
    "zone.nogo.hint":
      "Drag a rectangle over anything that must stay clear: a column, a stairway, a duct in the floor.",
    "zone.storage": "Storage area",
    "zone.storage.hint":
      "Stacking, buffer or intermediate storage. The area belongs to the customer, and no machine should stand in it.",
    "zone.operator": "Operator station",
    "zone.operator.hint":
      "Where somebody stands and works: console, control station, inspection point. Must stay clear.",
    "zone.service": "Service area",
    "zone.service.hint":
      "Space needed for maintenance: changing knives, pulling out a shaft, reaching in with a crane.",
    "zone.electrical": "Electrical cabinet",
    "zone.electrical.hint":
      "Switchboard, control cabinet or drive. Must stand clear and be reachable without climbing.",
    "zone.foundation": "Foundation",
    "zone.foundation.hint":
      "Pit, foundation or reinforced floor. A machine may stand here — that is what the area is for.",
    "zone.other": "Custom zone",
    "zone.other.hint":
      "A marking with a name of your own. It shows in the plan and follows the quote, but never warns.",
    "inspector.drawn": "Drawn object",
    "inspector.zoneKind": "Zone type",
    "inspector.name": "Name",
    "inspector.nothing":
      "Nothing selected. Click an object in the view or in the line list.",
    "inspector.posX": "Position X",
    "inspector.posY": "Position Y",
    "inspector.lengthX": "Length (X)",
    "inspector.widthY": "Width (Y)",
    "inspector.height": "Height",
    "inspector.turn90": "Turn 90°",
    "inspector.mirrorHint":
      "Mirrors the machine across the flow, putting the console on the other side (S)",
    "inspector.mirrored": "Mirrored",
    "inspector.mirrorDo": "Mirror",
    "cad.mirror": "Mirror the machine (S)",
    "submit.title": "Request a quote",
    "submit.identify":
      "We need to know who is asking in order to answer. Fill in your name and email below, or",
    "submit.logIn": "log in",
    "submit.signedIn":
      "Submitted as {name}. Change the details below if somebody else should get the answer.",
    "submit.emptyLine":
      "The specification holds no machine. Add at least one in the step The plant before you submit.",
    "submit.missing": "Missing: {what}.",
    "submit.needMachine": "at least one machine",
    "submit.needName": "your name",
    "submit.needEmail": "a valid email address",
    "submit.close": "Close",
    "submit.lead":
      "Specification {reference} with {machines} machines goes to INKAB: the machine list, the plan drawing, the zones and your notes. We will come back to you with a price proposal.",
    "submit.name": "Your name",
    "submit.email": "Email",
    "submit.company": "Company",
    "submit.phone": "Phone",
    "submit.message": "Message",
    "submit.messagePlaceholder":
      "Anything we should know? When the plant is due, what is already in place, what you are unsure about.",
    "submit.send": "Submit",
    "submit.sending": "Sending…",
    "submit.privacy":
      "We use these details to answer your enquiry, nothing else. No account needed.",
    "submit.thanks":
      "Thank you — specification {reference} has been submitted. We will be in touch.",
    "submit.next":
      "Nothing more is needed from you. Do save the PDF, so you hold the same specification we do.",
    "submit.notPersisted":
      "The specification was received, but this server does not keep data across a restart. Download the PDF and send it along so nothing is lost.",
    "submit.done": "Done",
    "submit.failed":
      "The server answered {status}. The specification was not submitted.",
    "submit.offline":
      "The network did not answer. The specification was not submitted.",
    "submit.logged": "Submitted quote {reference} to INKAB",
    "area.zones.kind": "Zone type",
    "area.zones.kindHelp":
      "What the area is decides what the rules say about it. A forklift aisle must stay clear, no machine may stand in a no-go area, and a foundation is the opposite — that is where a machine belongs.",
    "tool.measure": "Measure",
    "tool.wallHint":
      "Drag the way the wall should run. It locks to the nearest axis and becomes {mm} mm thick.",
    "tool.doorHint":
      "Drag where the door sits, along x or y. Locks to the nearest axis.",
    "tool.truckHint":
      "Drag a rectangle where the forklift drives or collects. It can be a whole aisle or just a pickup bay.",
    "tool.nogoHint": "Drag a rectangle to block off an area.",
    "tool.measureHint":
      "Drag between two points to measure. The end snaps to corners, and the line locks to 0, 45 and 90 degrees when it is close. Hold Shift to always lock the angle.",
    "inspector.aux": "Ancillary item",
    "inspector.catalogue": "Catalogue",
    "inspector.pos": "Position",
    "inspector.dims": "Size L×W×H",
    "inspector.position": "Position X, Y",
    "inspector.capacity": "Capacity",
    "inspector.power": "Power",
    "inspector.air": "Compressed air",
    "inspector.pit": "Pit",
    "inspector.lead": "Lead time",
    "inspector.clearance": "Machine clearance",
    "inspector.unverified":
      "The dimensions are estimates and have not been checked against drawings.",
    "inspector.product": "Product information",
    "inspector.settings": "Settings",
    "inspector.variant": "Version",
    "inspector.stepDownload": "Download STEP",
    "inspector.stepLogin":
      "STEP files require a login. The prototype delivers no CAD files.",
    "inspector.stepMissing":
      "{file} is not part of the prototype. In production you get a signed, logged download.",
    "dialog.close": "Close",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.name": "Name",
    "auth.company": "Company",
    "auth.failed": "Could not reach the server.",
    "quote.yes": "Yes",
    "quote.no": "No",
    "auth.register": "Create account",
    "auth.minPassword": "At least 8 characters.",
    "auth.busy": "Working…",
    "auth.cancel": "Cancel",
    "auth.missing": "Enter email and password.",
    "auth.wrong": "Wrong email or password.",
    "auth.invalid":
      "Check your details: a valid email, a name and a password of at least 8 characters.",
    "auth.taken": "This email address is already registered.",
    "auth.error": "Something went wrong.",
    "auth.note":
      "An account is needed to save projects, see prices and download documents.",

    /* Regelverket */
    "rule.reversed.t": "A machine faces the wrong way",
    "rule.reversedOut.d":
      "The outlet of {a} meets the outlet of {b}. One of them is turned half a turn — turn it with R or the handle so packages enter the next machine.",
    "rule.reversedIn.d":
      "The inlet of {a} meets the inlet of {b}. One of them is turned half a turn — turn it with R or the handle.",
    "model.dragHint": "Drag to move",
    "model.turnLeft": "Turn anticlockwise",
    "model.turnRight": "Turn clockwise",
    "model.remove": "Remove the machine",
    "model.removeDrawn": "Remove",
    "model.drawHint":
      "Drag on the floor. Dimensions and door clearances are shown in the plan view.",
    "model.orbit": "Camera",
    "model.tiltUp": "Tilt up",
    "model.tiltDown": "Tilt down",
    "model.rotateLeft": "Rotate view left",
    "model.rotateRight": "Rotate view right",
    "model.fit": "Fit",
    "model.zoomIn": "Zoom in",
    "model.zoomOut": "Zoom out",
    "model.view.overview": "Overview",
    "model.view.top": "From above",
    "model.view.infeed": "From the infeed",
    "model.view.side": "From the side",
    "model.view.outfeed": "From the outfeed",
    "nav.title": "Your project",
    "area.hall.title": "Hall size",
    "area.site.title": "The building",
    "area.site.why":
      "The hall’s dimensions, walls, doors, columns and whatever already stands in the building. Everything that affects where the new machines can go.",
    "area.plant.title": "The plant",
    "area.plant.why":
      "Drag machines in from the library at the top and place them in the hall. Machines snap to each other. Select a machine to set it up here.",
    "area.optional": "Optional",
    "area.optionalStep": "Optional step",
    "area.stepOf": "Step {n} of {total}",
    "area.quote.name": "Project name",
    "area.quote.nameHelp":
      "It heads the quote, names the PDF file, and is what we see when you submit.",
    "top.projectNamePlaceholder": "Name the project",
    "top.projectNameHint": "The project name heads the quote",
    "nav.status.doors": "{count} doors",
    "nav.status.noMachines": "No machines yet",
    "model.note": "Model view, dimensions in metres",
    "model.scaleUnit": "m",
    "model.clearHeight": "clear height {h} m",
    "area.hall.why":
      "Length, width and clear height. Everything else is measured against the building, and the quote relies on the plant fitting.",
    "area.walls.title": "Walls and doors",
    "area.walls.why":
      "Where the forklift drives in and out, and walls inside the hall. The doors decide where packages can come in and leave.",
    "area.zones.title": "Zones",
    "area.zones.why":
      "Everything you want to mark in the hall: the forklift aisle, the storage area, the operator station, the switchboard, the column nothing may be built around. Pick a zone type and draw — the rules know what each type means.",
    "area.machines.title": "Machine catalogue",
    "area.machines.why":
      "Drag the machines to where they should stand, in the plan or the model view. Each machine becomes a line in the quote.",
    "area.line.title": "Machines in the line",
    "area.line.why":
      "What you have chosen, in flow order, and what the rules say about it. Errors need fixing before the quote makes sense.",
    "area.product.title": "Package and capacity",
    "area.product.why":
      "Package size and weight, timber width and packages per hour. Set them before choosing machines: the rules check the machines against these figures, and conveyor lengths follow the package.",
    "area.quote.title": "Quote",
    "area.quote.why":
      "Check the basis and send it to INKAB. The sales engineer opens the same drawing you see.",
    "area.collapse": "Collapse the panel (F)",
    "area.panel": "Panel",
    "area.next": "Next: {title}",
    "area.previous": "Previous",
    "area.remove": "Remove",
    "area.tools": "Tools",
    "area.hall.size": "Size",
    "area.hall.heightTitle": "Clear height",
    "area.hall.heightHelp":
      "The lowest height under roof, beams or crane rails. The rules warn if a machine is taller.",
    "area.walls.list": "Doors and walls",
    "area.walls.empty":
      "No doors or walls yet. Choose Draw door and drag along the hall's edge.",
    "area.zones.list": "Drawn zones",
    "area.zones.empty": "No zones drawn yet. If none are needed, move on.",
    "area.line.list": "{count} machines",
    "area.line.empty":
      "No machines yet. Open Machine catalogue and drag in the first.",
    "area.line.check": "Check",
    "area.line.clean": "The rules find no problems.",
    "area.line.issues":
      "The rules find {errors} errors and {warnings} warnings.",
    "area.line.showIssues": "Show the issues",
    "area.product.width": "Timber width",
    "area.product.widthHelp":
      "The narrowest and widest timber to be run. The machines' ports must handle the whole range.",
    "area.product.package": "Package",
    "area.product.height": "Package height",
    "area.product.weight": "Package weight",
    "area.product.targetHelp":
      "How many packages per hour the line must handle. Machines below the target get a warning.",
    "area.quote.summary": "Summary",
    "area.quote.machines": "{count} machines",
    "area.quote.hall": "Hall {l} × {w} m",
    "area.quote.errors": "{count} errors to fix",
    "area.quote.noErrors": "No errors",
    "area.quote.disclaimer":
      "Price indication, not a binding quote. A real plant requires a site visit and design review.",
    "nav.status.walls": "{doors} doors, {walls} walls",
    "nav.status.zones": "{count} zones",
    "nav.status.machines": "{count} machines",
    "nav.status.lineOk": "No issues",
    "nav.status.lineIssues": "{errors} errors, {warnings} warnings",
    "nav.status.quote": "Price, drawing, sharing",
    "onboarding.loadingCatalogue":
      "Loading the machine catalogue — the template opens as soon as it arrives.",
    "dim.saved": "Saved dimension",
    "dim.savedTip":
      "Click to select. The selected dimension's ends can be dragged and snap to corners; Shift locks the angle to 0, 45 or 90 degrees.",
    "dim.note": "What is measured?",
    "dim.notePlaceholder": "E.g. clear between the columns",
    "dim.from": "From",
    "dim.to": "To",
    "dim.help":
      "The dimension appears on the drawing, in the quote and in the DXF file. It does not affect the layout.",
    "dim.list": "Saved dimensions",
    "dim.listHelp":
      "Measure with Measure distance (M) and choose Save dimension in the box that appears, and it stays on the drawing.",
    "dim.empty":
      "No saved dimensions. Measure with M and choose Save dimension.",
    "dim.noticeTitle": "Measured",
    "dim.saveMeasure": "Save dimension",
    "dim.discard": "Remove",
    "dim.noticeKeys": "Enter saves, Esc removes",
    "dim.full":
      "The drawing holds at most {max} dimensions. Remove one to save a new one.",
    "quote.kicker": "Quotation basis, draft",
    "quote.reference": "Reference",
    "quote.date": "Date",
    "quote.validUntil": "Price indication valid until",
    "quote.preparedBy": "Prepared by",
    "quote.customer": "Customer",
    "quote.company": "Company",
    "quote.companyPlaceholder": "Customer's company",
    "quote.contact": "Contact",
    "quote.contactPlaceholder": "Name at the customer",
    "quote.site": "Site",
    "quote.sitePlaceholder": "Town or sawmill",
    "quote.yourReference": "Your reference",
    "quote.yourReferencePlaceholder": "Customer's own project number",
    "quote.summary": "Summary",
    "quote.totalSize": "Overall size",
    "quote.floorArea": "Floor area incl. aisles",
    "quote.capacity": "Capacity",
    "quote.perHour": "{count} packages/h",
    "quote.agreedPrice": "Agreed price",
    "quote.price": "Price",
    "quote.priceByInkab": "Provided by INKAB",
    "quote.money": "SEK {v}",
    "quote.millions": "SEK {v} m",
    "quote.issuesBoth":
      "{errors} errors and {warnings} warnings in the layout.",
    "quote.issuesErrors": "{errors} errors in the layout.",
    "quote.issuesWarning": "{warnings} warning in the layout.",
    "quote.issuesWarnings": "{warnings} warnings in the layout.",
    "quote.issuesMustFix":
      "The document can still be produced, but the errors must be resolved before the plant can be built:",
    "quote.issuesReview":
      "The document can still be produced, but the points should be reviewed with an engineer:",
    "quote.plan": "Plan drawing",
    "quote.planNote": "Scale per scale bar, {reference}",
    "quote.planOf": "Plan drawing of {name}",
    "quote.machineList": "Machine list",
    "quote.col.pos": "Pos",
    "quote.col.name": "Description",
    "quote.col.sku": "Article",
    "quote.col.size": "Size l × w × h",
    "quote.col.options": "Options",
    "quote.col.qty": "Qty",
    "quote.col.rowPrice": "Line price",
    "quote.emptyLine": "The line is empty",
    "quote.total.machines": "Machines",
    "quote.total.install": "Installation",
    "quote.total.control": "Electrics and control",
    "quote.total.freight": "Freight",
    "quote.listPrice": "List price",
    "quote.sumExVat": "Total excl. VAT",
    "quote.margin": "Margin (not shown to customer)",
    "quote.loginForPrices":
      "Log in to see list prices. Without logging in, only a range is shown.",
    "quote.priceNote":
      "List price per {book}, excl. VAT. Installation and control are included as surcharges.",
    "quote.priceNoteGuest": "Price provided by INKAB. Contact us for a quote.",
    "quote.adjust.fixed": "Agreed total price",
    "quote.adjust.discount": "Discount {percent} %",
    "quote.adjust.other": "Adjustment",
    "quote.technical": "Technical requirements",
    "quote.power": "Power supply",
    "quote.air": "Compressed air",
    "quote.none": "None",
    "quote.nonePlural": "None",
    "quote.pits": "Floor pits",
    "quote.pitCount": "{count}",
    "quote.clearHeight": "Clear ceiling height",
    "quote.hall": "Hall",
    "quote.leadTime": "Lead time",
    "quote.weeks": "{count} weeks",
    "quote.manufacturing": "Manufacturing",
    "quote.assembly": "On-site assembly",
    "quote.bottleneck": "Bottleneck",
    "quote.noBottleneck": "None identified",
    "quote.basis": "Dimensions and timber",
    "quote.assumptions": "Assumptions and exclusions",
    "quote.draft": "Draft",
    "quote.assume.floor":
      "Level concrete floor with a load capacity of at least 25 kN/m², and the existing line delivering packages at 900 mm height.",
    "quote.assume.truck":
      "Forklift aisles and pickup bays are those drawn by the customer; none are assumed on your behalf.",
    "quote.truck.none":
      "No forklift aisle is drawn — forklift traffic has therefore not been checked against the layout.",
    "quote.truck.one":
      "{count} forklift area drawn, narrowest clear width {width} m.",
    "quote.truck.many":
      "{count} forklift areas drawn, narrowest clear width {width} m.",
    "quote.assume.dims": "The dimensions come from the machine library.",
    "quote.assume.unverified":
      "{count} of {total} machines have estimated dimensions not checked against drawings.",
    "quote.assume.verified": "All included machines have verified dimensions.",
    "quote.assume.unpriced":
      "{count} machines have no catalogue price and are not included in the total: {names}. INKAB quotes these separately.",
    "quote.assume.unpricedOne":
      "{names} has no catalogue price and is not included in the total. INKAB quotes it separately.",
    "quote.assume.excluded":
      "Electrical design, risk assessment, hall survey, foundation drawings and building works are not included.",
    "quote.assume.vat":
      "Prices exclude VAT and apply to delivery ex works unless otherwise agreed.",
    "quote.assume.disclaimer":
      "This document is generated by the configurator and is a price indication, not a binding quote. It is reviewed by sales before being sent. Questions: {phone}.",
    "quote.footer":
      "Reference {reference}, {today}. Price indication, not a binding quote.",
    "quote.back": "Back to the view",
    "quote.downloadPdf": "Download PDF",
    "quote.submit": "Submit quote",
    "quote.toolbarHint":
      "The PDF is set for A4 and saved through your browser’s print dialog. Submitting the quote sends the specification to INKAB along with your contact details.",
    "quote.legend.machine":
      "Machine; the number is its position in the machine list",
    "quote.legend.aux": "Control desk and magazine",
    "quote.legend.zone": "Machine zone — clear space that must be kept",
    "quote.legend.note":
      "Dimensions are in metres. The drawing is generated from the configuration and does not replace a dimensioned plant drawing.",
    "csv.length": "Length (m)",
    "csv.width": "Width (m)",
    "csv.height": "Height (m)",
    "csv.power": "Power (kW)",
    "csv.rowPrice": "Line price (SEK)",
    "template.projectName": "{name} — pre-study",
    "template.newProject": "New plant",
    "template.strolinje.name": "Forklift sticker stacking – single",
    "template.strolinje.desc":
      "Roller conveyor in, sticker stacker with magazine, light press, strapping and buffer out.",
    "template.multilinje.name": "Forklift sticker stacking – multi",
    "template.multilinje.desc":
      "Multi sticker stacker with vacuum lift, hydraulic press and automatic strapping.",
    "template.demo.name": "Demo plant",
    "template.demo.desc":
      "A 60 × 30 m hall someone has already drawn: fifteen machines where they stand, three doors, five zones and two dimensions. Opens exactly as it was drawn.",
    "template.underslag.name": "Bearer placement",
    "template.underslag.desc":
      "Bearer placer with height-adjustable conveyor, side protection and strapping.",
    "template.komplett.name": "Complete package handling",
    "template.komplett.desc":
      "Sticker stacking, press, side protection, strapping and wrapping through to outfeed.",
    "draw.pickupOutfeed": "Outfeed pickup bay",
    "draw.pickup": "Pickup bay",
    "draw.door": "Door {letter}",
    "draw.wall": "Wall {n}",

    "diag.title": "Diagnostics, {count} items",
    "diag.show": "Show in view",
    "diag.close": "Close",
    "rule.addFix": "Add {machine}",
    "rule.overlap.t": "Machines overlap",
    "rule.overlap.d": "{a} and {b} run into each other over {area} m².",
    "rule.service.t": "Service zone blocked",
    "rule.service.d":
      "{other} stands in the service zone of {machine}. Maintenance access becomes difficult.",
    "rule.clearance.t": "Machine clearance intruded",
    "rule.clearance.d":
      "{other} stands inside the clearance around {machine}. The free space around the machine must be kept.",
    "rule.clearanceObj.d": "{obj} reaches into the clearance around {machine}.",
    "rule.safety.t": "Safety zone lies in the forklift aisle",
    "rule.safety.d":
      "The safety zone around {machine} cuts across {aisle}. A forklift cannot pass through an active safety zone.",
    "rule.aisleOut.t": "The forklift aisle lies outside the hall",
    "rule.aisleOut.d": "{aisle} extends beyond the hall's {l} × {w} m.",
    "rule.aisleNarrow.t": "The forklift aisle is narrow",
    "rule.aisleNarrow.d":
      "{aisle} is {w} m at its narrowest. A counterbalance truck carrying a package normally needs at least {min} m.",
    "rule.noAisle.t": "No forklift aisle or pickup bay",
    "rule.noAisle.d":
      "Draw where the forklift drives and collects finished packages. Without it, neither space nor access can be checked.",
    "rule.auxAisle.t": "{machine} stands in the forklift aisle",
    "rule.auxAisle.d":
      "{machine} stands in {aisle}. The forklift cannot get past.",
    "rule.magazine.t":
      "The magazine cannot be reached without passing the machines",
    "rule.magazine.d":
      "The forklift has to pass {blocking} to refill {magazine}.",
    "rule.aisleDoor.t": "The forklift aisle reaches no door",
    "rule.aisleDoor.d":
      "{aisle} does not connect to any of the hall's doors. Check how the forklift gets in and out.",
    "rule.capacity.t": "Capacity falls short of the target",
    "rule.capacity.d":
      "{machine} handles {has} packages/h but the line is dimensioned for {target} packages/h.",
    "rule.package.t": "The package does not fit the machine",
    "rule.package.d":
      "The package {label} of {value} m falls outside {machine}: {min}–{max} m.",
    "rule.portWidth.t": "The port does not cover the whole timber width range",
    "rule.portWidth.d":
      "Port {port} on {machine} takes {portMin}–{portMax} m, but the line is to run {prodMin}–{prodMax} m.",
    "rule.weight.t": "The package is too heavy",
    "rule.weight.d": "{kg} kg exceeds the {max} kg maximum of {machine}.",
    "rule.outsideHall.t": "The machine ends up outside the hall",
    "rule.outsideHall.d": "{machine} lies beyond the hall's {l} × {w} m.",
    "rule.tooTall.t": "The machine is taller than the hall",
    "rule.tooTall.d": "{machine} is {h} m tall; the clear height is {clear} m.",
    "rule.hitWall.t": "The machine collides with a wall",
    "rule.hitNogo.t": "The machine stands in a no-go area",
    "rule.hitObj.d": "{machine} overlaps {obj}.",
    "rule.inAisle.t": "The machine stands in the forklift aisle",
    "rule.inAisle.d":
      "{machine} lies in {aisle}. Move the machine or redraw the zone.",
    "rule.requires.t": "A required machine is missing",
    "rule.requires.d": "{machine} needs {needs} in order to work.",
    "rule.conflict.t": "The machines cannot be combined",
    "rule.conflict.d": "{machine} cannot be combined with {other}.",
    "rule.unknown.t": "The machine is not in the library",
    "rule.unknown.d": "{machine}: {reason}",
    "rule.reasonMissing": "The machine is not in the library.",
    "product.length": "length",
    "product.width": "width",
    "product.height": "height",
    "fallback.withFixes":
      "The assistant is running without an API key, so these are the rule engine's own suggested fixes — not an AI analysis. The layout has {errors} errors and {warnings} warnings.",
    "fallback.clean":
      "The assistant is running without an API key. The rule engine finds no problems in this layout.",
    "fallback.noFixes":
      "The assistant is running without an API key. The rule engine finds {errors} errors and {warnings} warnings, but none of them has an automatic fix.",

    /* Guide, tips och start- och slutpunkter */
    "tip.select.title": "Select and move",
    "tip.select.body":
      "Click something to see and change it, and drag to move it. Shift-click selects several, a box dragged across the floor encloses, and double-clicking a machine selects the whole line – then everything moves in one drag. Machines snap to each other's ports and edges; hold Alt to follow the grid only. Zones and objects are resized with the corner handles, roller conveyors with the handle at the end.",
    "tip.select.hint":
      "Click to select, shift-click for several, drag a box to enclose. Double-click a machine to select the whole line.",
    "tip.wall.title": "Draw wall",
    "tip.wall.body":
      "Partition and inner walls. Drag the way the wall runs — it straightens itself and snaps to neighbouring walls. The hall's outer walls are already there.",
    "tip.wall.hint":
      "Drag from one end to the other. The wall straightens and snaps to neighbouring walls.",
    "tip.door.title": "Draw door",
    "tip.door.body":
      "Where the forklift drives in and out. Drag along a wall or the hall's edge — the door is set into the wall, and the distance to the nearest wall on both sides is shown while you drag.",
    "tip.door.hint":
      "Drag along a wall or the hall's edge. The distance to the wall on both sides is shown while you drag.",
    "tip.zone.title": "Draw a zone",
    "tip.zone.body":
      "An area you mark in the hall. You pick its type in the panel — forklift aisle, no-go area, storage, operator station, service area, switchboard, foundation or one of your own.",
    "tip.zone.hint": "Drag a rectangle where the zone belongs.",

    "tip.measure.title": "Measure distance",
    "tip.measure.body":
      "Drag between two points to see the distance. The end snaps to corners of the hall, walls, doors and machines, and the line locks to 0, 45 and 90 degrees when it is close. Release, optionally note what is measured, and choose Save dimension to keep it on the drawing.",
    "tip.measure.hint":
      "Drag between two points. The end snaps to corners, and a square shows when it does. The line locks to 0, 45 and 90 degrees; hold Shift to always lock it. When you release you can add a comment and choose Save dimension or Remove.",
    "tip.zones.body":
      "Shows the dashed areas around the machines: free space, service areas and safety zones that must be kept clear. A legend appears in the lower left corner of the plan.",
    "cad.hallResize.title": "Resize the hall",
    "cad.hallResize.body":
      "Drag the edge or corner. The size is shown while you drag, and everything can also be typed in exactly under Hall and zones.",
    "cad.drawn.wall":
      "Drag to move. Select to change length, height or delete.",
    "cad.drawn.door":
      "Drag along the wall to move the door — the distance to the walls on both sides is shown while you drag.",
    "cad.drawn.truck":
      "The forklift's area. Machines are kept out of it. Drag to move.",
    "cad.drawn.nogo":
      "Nothing may stand here. The rules warn if a machine ends up here. Drag to move.",
    "guide.kicker": "Get started",
    "guide.progress": "{done} of {total} steps done",
    "guide.close": "Close",
    "guide.closeTip":
      "The guide can be reopened with the Get started button at the bottom left.",
    "guide.openTip":
      "Show the steps for drawing the building and building the plant.",
    "guide.next": "Next",
    "guide.nextStep": "Next step: {title}",
    "guide.hall.title": "Set the hall size",
    "guide.hall.why":
      "Everything else is measured against the building: where the walls run, where machines may stand and whether the forklift can get round.",
    "guide.hall.drag":
      "Or drag the hall's right edge, bottom edge or corner directly in the drawing.",
    "guide.hall.ok": "The size is right",
    "guide.doors.title": "Draw the doors",
    "guide.doors.why":
      "The doors are where the forklift drives in and out. They decide where packages can come in and leave.",
    "guide.doors.body":
      "Drag along the hall's edge or a wall. The distance to the nearest wall on both sides is shown while you drag, and when you move the door later.",
    "guide.doors.none": "No doors",
    "guide.zones.title": "Mark no-go and forklift zones",
    "guide.zones.why":
      "Columns, stairs and switchboards must not be built over, and the forklift needs its aisle. The rules check both.",
    "guide.zones.pickup": "+ Pickup bay",
    "guide.zones.pickupTip":
      "Adds a pickup bay at the plant's outfeed, on the side the forklift collects from. Move or change it afterwards.",
    "guide.zones.none": "Not needed",
    "guide.points.title": "Mark start and end",
    "guide.points.why":
      "Where packages come in and where they leave. New machines are placed at the start point.",
    "guide.points.body":
      "Drag START in the drawing and write why it is there. If there are several possible locations, add more points with a line on why.",
    "guide.points.ok": "That's enough",
    "guide.machines.title": "Drag in machines",
    "guide.machines.why":
      "Machines stand where you put them. Drag them from the catalogue on the left, or click to place them at the start point.",
    "guide.quote.title": "Prepare the quote",
    "guide.quote.why":
      "Price, drawing and machine list in one shareable document.",
    "guide.quote.go": "Compile quote",
    "rail.tools": "Tools",
    "rail.layers": "Show",
    "rail.zones": "Machine zones",
    "rail.flow": "Flow direction",
    "cad.flow": "Show flow direction",
    "tip.flow.body":
      "One arrow through each machine, from its infeed to its outfeed, so you can see which way the packages travel along the line. Key P.",
    "tool.object": "Object",
    "tip.object.title": "Place objects",
    "tip.object.body":
      "Forklifts, staff, workbenches, columns, pallet racks and machines already standing in the hall. Click to place an object at its usual size, or drag to give it your own dimensions. Objects are not added to the quote’s machine list.",
    "tip.object.hint":
      "Click to place, drag for your own size. The tool stays selected until you press Esc.",
    "object.truck": "Forklift",
    "object.truck.hint":
      "A counterbalance forklift with forks, 3.6 × 1.3 m. Shows where the forklift works; it does not block the area.",
    "object.person": "Staff",
    "object.person.hint":
      "An operator or other staff member. Shows where people stand and move; it does not block the area.",
    "object.bench": "Workbench",
    "object.bench.hint":
      "A workbench or table, 2.0 × 0.8 m. A machine cannot stand where the bench is.",
    "object.pillar": "Column",
    "object.pillar.hint":
      "A structural column, 0.5 × 0.5 m. Click at each column position. A machine cannot stand in a column.",
    "object.rack": "Pallet rack",
    "object.rack.hint":
      "A pallet rack or other storage racking, 2.7 × 1.1 m. A machine cannot stand in the rack.",
    "object.existing": "Existing machine",
    "object.existing.hint":
      "A machine or piece of equipment already in the hall that will stay. Drag it out to its size and name it in the panel. New machines may not be placed in it.",
    "zone.outside": "Outside the building",
    "zone.outside.hint":
      "Part of the rectangle that is not floor: this is how an L- or U-shaped hall is drawn. No machines may stand here.",
    "zone.angled": "Angled wall",
    "zone.angled.hint":
      "A cut-off corner: the area outside a slanted wall. Drag a box in the corner; the diagonal becomes the wall. Turn with R if the wrong corner was cut.",
    "cad.drawn.zone": "Drag to move. Select to change type, size or remove.",
    "cad.drawn.object": "Drag to move. Select to change type, size or remove.",
    "rule.hitObject.t": "The machine stands in an object",
    "rule.tooShort.t": "The machine is shorter than the package",
    "rule.tooShort.d":
      "{machine} is {has} m long, but the packages are {pkg} m and the machine needs to be at least {need} m. Choose a longer version or click Fit length to package.",
    "inspector.objectKind": "Object type",
    "inspector.selectLine": "Select the whole line",
    "inspector.packageNeeds": "The package needs",
    "inspector.fitPackage": "Fit length to package",
    "list.title": "Objects in the layout",
    "list.machine": "Machine",
    "list.kind.wall": "Wall",
    "list.kind.door": "Door",
    "list.kind.zone": "Zone",
    "list.kind.object": "Object",
    "list.kind.dimension": "Dimension",
    "list.machines": "Machines",
    "list.walls": "Walls and doors",
    "list.zones": "Zones",
    "list.objects": "Other objects",
    "list.dimensions": "Dimensions",
    "list.selectAll": "Select all",
    "list.empty":
      "Nothing in the layout yet. What you draw and drag in appears here.",
    "list.doubleClick": "Double-click to select the whole line",
    "list.hasError": "Has errors to fix",
    "list.hasWarning": "Has warnings",
    "list.keys":
      "Shift-click selects several. Double-clicking a machine selects the whole line. Drag a box in the plan to enclose.",
    "multi.title": "{count} selected",
    "multi.help":
      "Drag any of the selected items to move everything at once, or use the arrow keys (shift for one metre). R turns, Delete removes, Ctrl+D duplicates.",
    "multi.turnCcw": "Turn anticlockwise",
    "multi.turnCw": "Turn clockwise",
    "multi.duplicate": "Duplicate selection",
    "multi.remove": "Remove {count} items",
    "area.objects.title": "Columns and existing equipment",
    "nav.status.objects": "{count} objects",
    "area.objects.kind": "Object type",
    "area.objects.why":
      "Whatever stands in the hall but is not a new machine: columns, pallet racks, benches, machines that will stay — and forklifts and staff, to see how they move around the line.",
    "area.objects.how":
      "Click in the plan to place the object, or drag a box for your own size. The tool stays selected so you can place a row of columns.",
    "area.objects.list": "Placed objects",
    "area.objects.empty":
      "No objects yet. Choose a type above and click in the plan.",
    "area.underlay.title": "Floor plan as background",
    "area.underlay.on": "Added",
    "area.underlay.off": "None",
    "area.underlay.why":
      "Add an image or PDF of the building’s floor plan underneath the layout. Slanted walls, columns and existing machines show up straight away, and you draw what should be checked on top — an angled wall, the columns, what stays.",
    "area.underlay.pick": "Choose floor plan",
    "area.underlay.loading": "Reading the drawing …",
    "area.underlay.error":
      "The file could not be read. Use an image (png, jpg) or a PDF.",
    "area.underlay.width": "Width",
    "area.underlay.scaleHelp":
      "Scale: enter how wide the drawing is in reality. Measure a known wall on the drawing with the Measure tool and adjust the width until the dimension matches.",
    "area.underlay.opacity": "Visibility",
    "area.underlay.fit": "Place in hall corner",
    "area.underlay.private":
      "The drawing is only stored in your browser. It is not included in the share link or the quote.",
    "diag.titleShort": "Findings",
    "diag.dragHint":
      "Drag the header to move the list. Double-click to collapse it.",
    "diag.resetPos": "Back to the corner",
    "diag.collapse": "Collapse",
    "diag.expand": "Expand",
    "diag.errorsHead": "Errors – must be fixed ({count})",
    "diag.warningsHead": "Warnings – should be reviewed ({count})",
    "diag.infoHead": "Information ({count})",
    "quote.pitsHint":
      "Machines that sit recessed in the floor, such as lift tables and some conveyors, need a cast pit in the concrete. The number of pits affects the groundwork in the building.",
    "legend.zones.title": "Machine zones",
    "legend.zones.clearance": "Free space:",
    "legend.zones.clearance.d":
      "distance around the machine to be kept clear of other equipment.",
    "legend.zones.service": "Service area:",
    "legend.zones.service.d":
      "room for maintenance, refilling and the operator.",
    "legend.zones.safety": "Safety zone:",
    "legend.zones.safety.d": "nobody may be here while the machine is running.",
    "legend.zones.pit": "Pit:",
    "legend.zones.pit.d": "the machine sits recessed in the floor.",
    "legend.zones.toggle": "Hide the zones with G.",
    "ai.prompt.shorter": "Optimise the layout to make it shorter",
    "ai.prompt.warnings": "Why am I getting these warnings?",
    "ai.prompt.otherSide": "What if the forklift comes from the other side?",
    "ai.filePrompt.drawHall": "Draw the building from this drawing",
    "ai.filePrompt.buildLine": "Build the line from this flow",
    "ai.filePrompt.describe": "What do you see in the image?",
    "ai.serverStatus": "The server responded with {status}.",
    "ai.offline": "The network did not respond.",
    "ai.unavailable":
      "The assistant is temporarily unavailable. The tool works without it.",
    "ai.placeholder": "Ask about placement, capacity or price…",
    "ai.filePlaceholder": "What should I do with the file?",
    "ai.variantCount": "{count} proposals",
    "ai.title": "Assistant",
    "ai.noApiKey": "No API key",
    "ai.queued":
      "Your files have been sent. You will be notified at the top left when the proposal is ready — keep drawing in the meantime.",
    "ai.scaleUnverified":
      "The scale is not confirmed: the assistant found no dimension on the drawing to scale from, so the building dimensions are a guess. Type in a known dimension and it will recalculate.",
    "ai.noAnswer": "The assistant finished without writing an answer.",
    "ai.noAnswerMaxRounds":
      "The assistant finished without writing an answer — it hit the limit of {rounds} working rounds.",
    "ai.noTools": "No tools were called.",
    "ai.thinking": "Thinking…",
    "ai.slowHint":
      "Files take a while to read. Next time you can choose Build in the background and keep drawing in the meantime.",
    "ai.attachLabel": "Attach drawing or image",
    "ai.attachTitle":
      "Attach a drawing of the building or an image of the flow (png, jpg, pdf)",
    "ai.reading": "Reading…",
    "ai.attach": "Attach",
    "ai.backgroundTitle":
      "The assistant works in the background and lets you know when the proposal is ready",
    "ai.background": "Build in the background",
    "ai.send": "Send",
    "ai.previewing": "Previewing “{name}”. Click Preview again to go back.",
    "ai.variant.unchanged": "Unchanged ({value})",
    "ai.variant.length": "Length {diff}",
    "ai.variant.capacity": "Capacity {diff}",
    "ai.variant.issues": "Issues {before} → {after}",
    "ai.variant.showing": "Showing",
    "ai.variant.preview": "Preview",
    "ai.variant.apply": "Use",
    "ai.tool.get_machine_library": "machine library",
    "ai.tool.get_current_layout": "layout check",
    "ai.tool.add_machine": "adding machine",
    "ai.tool.remove_machine": "removing machine",
    "ai.tool.set_hall": "building dimensions",
    "ai.tool.estimate_price": "price estimate",
    "ai.tool.clear_line": "clearing the line",
    "ai.tool.draw_hall": "drawing the building",
    "ai.tool.propose_variant": "saving proposal",
    "draftJob.offline":
      "The network did not respond. Try again, or draw by hand for now.",
    "draftJob.kicker": "Before you start",
    "draftJob.title": "Do you have a drawing or a sketch?",
    "draftJob.intro":
      "Upload a drawing of the building or an image of the intended flow, and the assistant will build a proposal for you. It takes a few minutes and runs in the background — you can draw and add machines in the meantime, and you will be notified here in the tool when the proposal is ready.",
    "draftJob.chooseLabel": "Choose drawing or image",
    "draftJob.addMore": "Add more",
    "draftJob.chooseFiles": "Choose files",
    "draftJob.fileHint": "png, jpg or pdf, max {max} files",
    "draftJob.noteLabel": "What should the plant do? (optional)",
    "draftJob.notePlaceholder":
      "E.g. 18 packages per hour, forklift stick laying, the building is 48 m long.",
    "draftJob.scaleHint":
      "Please include a known dimension. Without a scale a drawing cannot be measured, and the assistant will say so instead of guessing.",
    "draftJob.send": "Send and start drawing",
    "draftJob.skip": "No thanks — I'll draw it myself",
    "draftJob.tool.get_machine_library": "read the machine library",
    "draftJob.tool.get_current_layout": "checked the layout",
    "draftJob.tool.add_machine": "added a machine",
    "draftJob.tool.remove_machine": "removed a machine",
    "draftJob.tool.set_hall": "set the building dimensions",
    "draftJob.tool.clear_line": "cleared the line",
    "draftJob.tool.draw_hall": "drew the building",
    "draftJob.tool.estimate_price": "estimated the price",
    "draftJob.tool.propose_variant": "saved a proposal",
    "draftJob.building": "The assistant is building your proposal",
    "draftJob.progress": "{step} for {since}, total {total}",
    "draftJob.timeHint":
      "The model thinks between steps — that is usually where the time goes. Admins can see the full time breakdown under Assistant.",
    "draftJob.failed": "The proposal was not completed",
    "draftJob.notFinishedSentence": "The assistant did not finish.",
    "draftJob.ready": "Your proposal is ready",
    "draftJob.notFinished": "The assistant did not finish",
    "draftJob.scaleUnverified":
      "The scale is not confirmed. The assistant found no dimension to scale the drawing from, so the building dimensions are a guess — measure on site before you go further.",
    "draftJob.noProposal":
      "No proposal was saved. The text above is what the assistant replied; below is what it did.",
    "draftJob.apply": "Use the proposal",
    "draftJob.dismiss": "Done — remove",
    "draftJob.builtBy": "Built by {model}.",
    "draftJob.builtByRounds": "Built by {model} in {rounds} rounds.",
    "draftJob.undoHint": "You can undo with Ctrl+Z if you use a proposal.",
    "draftJob.rounds": "{rounds} working rounds",
    "draftJob.maxRounds": "hit the limit and did not finish",
    "draftJob.noTools":
      "No tools were called. The model probably never read the files.",
    "draftJob.toolErrors":
      "The errors above come from the tools, not the model: they show what it tried to do that did not work.",
    "draftJob.summary.machines": "{count} machines",
    "draftJob.summary.line": "line {length} m",
    "draftJob.summary.hall": "building {length} × {width} m",
    "draftJob.summary.walls": "{count} walls",
    "draftJob.summary.doors": "{count} doors",
    "history.copyPrompt": "Copy the history:",
    "history.count": "{count} events",
    "history.empty":
      "Nothing has happened in the project yet. Everything you do from here ends up in the list: uploaded drawings, questions to the assistant, changes to the line.",
    "history.hide": "Hide",
    "history.show": "Show",
    "history.copied": "Copied",
    "history.copy": "Copy as text",
    "history.confirmClear": "Yes, clear the history",
    "history.clear": "Clear",
    "history.storageNote":
      "The history is stored in this browser and is included when you save the proposal.",
    "machineImages.productPage": "Product page",
    "machineImages.datasheet": "Datasheet",
    "proposal.logIn": "Log in to save proposals.",
    "proposal.fetchFailed": "Could not load your proposals.",
    "proposal.serverStatus": "The server responded with {status}.",
    "proposal.saved": "Saved.",
    "proposal.savedTemporary":
      "Saved on this server instance only. {reason} It will be lost on restart.",
    "proposal.offline": "The network did not respond.",
    "proposal.openFailed": "The proposal could not be opened.",
    "proposal.saveAs": "Save this proposal as",
    "proposal.saving": "Saving…",
    "proposal.save": "Save",
    "proposal.nameHint":
      "Reference {reference}. If you save with a name that already exists, it is added as a new proposal — the name is a label, not a key.",
    "proposal.empty": "No saved proposals yet.",
    "proposal.open": "Open",
    "share.loaded.title": "Shared configuration opened.",
    "share.loaded.body":
      "Reference {reference}. Changes you make here do not affect the sender's version — share a new link if you want to send them back.",
    "share.loaded.previousDraft":
      "Your previous draft is still there and can be restored.",
    "share.unreadable.title": "The link could not be read.",
    "share.unreadable.body":
      "It was probably cut off along the way — email clients break long links. Ask the sender to send it again, preferably as a clickable link rather than as text.",
    "share.outdated.title":
      "The link contains a configuration that is no longer valid.",
    "share.outdated.body":
      "It was made in an older version of the configurator. Ask the sender to open their configuration and share a new link.",
    "share.restore": "My previous draft",
    "model.noModels":
      "No machine models added yet – showing footprints. Run scripts/step-to-glb.mjs and point to the GLB in admin.",
    "model.withModels": "{count} of {total} machines have a model.",
    "model.mismatchRow":
      "{machine}: the model is {model} m but the library says {library} m",
    "model.missingTitle": "The model file could not be loaded",
    "model.missingBody":
      "The machine is drawn as its footprint for now. The most common cause is that the server lacks DATABASE_URL – uploaded models then live only in memory and disappear when the instance restarts.",
    "model.mismatchTitle": "Model and dimensions differ",
    "model.mismatchBody":
      "The model is shown at its true size – it comes dimensionally correct from the STEP file, so it is the machine data that needs correcting. Upload the file again in admin and the dimensions are taken from there.",
    "inspector.length": "Length, m",
    "inspector.lengthLess": "Half a metre shorter",
    "inspector.lengthMore": "Half a metre longer",
    "inspector.lengthRange":
      "Adjustable {min}–{max} m. You can also drag the handle in the plan.",
    "cad.lengthHandle": "Drag to change the length",
    "cad.snapHint":
      "Machines snap to each other's ports and edges. Hold Alt to follow the grid only.",
    "area.zones.draw": "Draw a zone",
    "area.zones.drawing": "Drawing – click to stop",
    "area.zones.drawHelp":
      "Drag a box in the plan. The tool stays on with the same kind until you press Esc. Change a zone afterwards by dragging its corners.",
    "cad.resizeHandle": "Drag the corner to resize",
    "rule.capacityPending.t": "Capacity is compared once you have entered it",
    "rule.capacityPending.d":
      "The target is still the default {target} packages/h. Enter package and capacity in step 2 and the machines are compared against your own target.",
    "rule.capacity.fixParam":
      "Solution: set {param} to {target} in the machine's settings.",
    "rule.capacity.fixParallel":
      "Solution: {count} × {machine} side by side reach the target, or ask INKAB about a faster model.",
    "rule.capacity.fixParamButton": "Set the rate to {target} packages/h",
    "library.title": "Library",
    "library.all": "All machines",
    "library.objects": "Other objects",
    "library.zones": "Zones",
    "library.hide": "Hide the library",
    "library.show": "Show the library",
    "library.drawInPlan": "Drag a box in the plan",
    "library.dragHint":
      "Drag into the plan, or click to place it on free floor.",
    "area.machines.inBar":
      "The machine library ({count} machines) is in the menu at the top. Drag machines into the plan; here you set up the selected one.",
    "category.infeed": "Infeed",
    "category.stacking": "Package stacking",
    "category.stickers": "Sticker placing",
    "category.transport": "Conveyors",
    "category.processing": "Lifts and presses",
    "category.finishing": "Packaging",
    "category.outfeed": "Outfeed",
    "category.control": "Controls",
    "tour.title": "Guided introduction",
    "tour.button": "Guide",
    "tour.restart": "Start the guided introduction again",
    "tour.progress": "Guide, {n} of {total}",
    "tour.skip": "Skip the guide",
    "tour.back": "Back",
    "tour.next": "Next",
    "tour.finish": "Start drawing",
    "tour.welcome.t": "Welcome to the INKAB layout configurator",
    "tour.welcome.d":
      "In a few minutes we show you where everything is. You can skip the guide and start it again with the Guide button in the top bar.",
    "tour.steps.t": "Four steps",
    "tour.steps.d":
      "The building, package and capacity, the plant and the quote documents. Click a step to go there; a tick shows it is done.",
    "tour.panel.t": "Settings for the step",
    "tour.panel.d":
      "The blue box at the top says what you do in this step. When you select a machine or an object, its settings appear here instead.",
    "tour.library.t": "The library",
    "tour.library.d":
      "Machines, other objects and zones. Drag a machine into the plan, or click to place it on free floor. Sub-machines such as the sticker magazine are added automatically.",
    "tour.canvas.t": "The plan",
    "tour.canvas.d":
      "Drag the machines where they belong; they snap to each other. Shift-click selects several, a box across the floor encloses, a double-click selects the whole line. Ctrl+Z undoes a whole drag.",
    "tour.tools.t": "Tools",
    "tour.tools.d":
      "Draw walls, doors and zones, place columns and trucks, and measure distances. The shortcut is on each button; Esc returns to Select.",
    "tour.objects.t": "Everything in the layout",
    "tour.objects.d":
      "A list of machines, walls, zones and objects. Click to select; a red circle is an error, a yellow triangle a warning.",
    "tour.status.t": "Dimensions, capacity and findings",
    "tour.status.d":
      "The plant's dimensions and capacity. Errors (red) must be fixed, warnings (yellow) should be reviewed – click to see the list and suggested solutions.",
    "tour.done.t": "Ready to start",
    "tour.done.d":
      "Begin with the building: the hall's dimensions, doors and whatever already stands there. Start the guide again any time with Guide in the top bar.",
    "legend.zones.question": "What do the dashed areas mean?",
    "app.loading": "Loading…",
    "diag.codeHint": "Rule {code} – quote the code if you contact INKAB.",
    "quote.issueTimes": "{count} places",
    "rule.short.R-103": "Collision",
    "rule.short.R-104": "Service blocked",
    "rule.short.R-105": "Safety zone in aisle",
    "rule.short.R-106": "Too close",
    "rule.short.R-107": "Unknown machine",
    "rule.short.R-201": "Truck aisle",
    "rule.short.R-203": "In the aisle",
    "rule.short.R-204": "Magazine access",
    "rule.short.R-205": "No truck aisle",
    "rule.short.R-207": "Aisle without door",
    "rule.short.R-301": "Capacity",
    "rule.short.R-302": "Package size",
    "rule.short.R-303": "Too heavy",
    "rule.short.R-304": "Timber width",
    "rule.short.R-305": "Too short",
    "rule.short.R-401": "Outside the hall",
    "rule.short.R-402": "Too tall",
    "rule.short.R-403": "Wall or no-go",
    "rule.short.R-404": "In the aisle",
    "rule.short.R-405": "Inside an object",
    "rule.short.R-501": "Machine missing",
    "rule.short.R-602": "Wrong way round",
    "area.product.limitedBy": "Limited by {name}, {count} pkg/h.",
    "area.product.meets": "The line meets the target.",
    "area.product.today": "The line handles today",
    "library.add": "Add",
    "library.searchShort": "Search",
    "model.loadingFigure": "Building the 3D model",
    "nav.done": "Done",
    "top.home": "Home",
    "start.title": "Plan the package line in your own hall",
    "start.lead":
      "Draw the building, describe the package and place the machines. You get a drawing, a 3D model and a quote basis that we price.",
    "start.new": "Start a new project",
    "start.fromTemplate": "Start from a standard layout",
    "start.noAccount":
      "No account needed to draw. Sign in when you want to save or send.",
    "start.anim.label":
      "A package line is built in a hall: the machines are placed one at a time and the packages start moving",
    "start.anim.caption":
      "Forklift sticker stacking, single: from empty hall to flow",
    "start.anim.replay": "Play again",
    "start.steps.title": "Four steps from empty hall to quote basis",
    "start.step1.title": "The building",
    "start.step1.body":
      "Walls, doors, columns and zones. Upload a floor plan as a reference, angled walls included.",
    "start.step2.title": "Package and capacity",
    "start.step2.body":
      "Package dimensions and weight, timber width and how many packages per hour the line must handle.",
    "start.step3.title": "The plant",
    "start.step3.body":
      "Place machines from the library. The rules check collisions, forklift aisles and capacity while you draw.",
    "start.step4.title": "Quote basis",
    "start.step4.body":
      "Price per machine, drawing and 3D view. Share with colleagues or send to INKAB.",
    "start.slow.label": "Packages riding a conveyor through a gate",
    "start.slow.caption":
      "The line never runs faster than its slowest machine. Hover over the conveyor.",
    "start.continue.title": "Continue where you left off",
    "start.continue.untitled": "Untitled project",
    "start.continue.meta": "Hall {hall}, {count} machines",
    "start.continue.empty": "No project started in this browser yet.",
    "start.continue.saved":
      "The drawing is saved automatically in the browser. Sign in to keep it in your account.",
    "start.library.title": "The machine library",
    "start.library.lead":
      "{count} machines in {categories} categories, all with dimensions, capacity and placement rules.",
    "start.library.categories": "Categories",
    "start.footer": "INKAB, machines for package and timber handling",
    "start.footer.call": "Questions about a layout? Call",
    "cad.hallTitle": "Hall {length} × {width} m, clear height {height} m",
    "tour.dontShow": "Don't show the guide automatically for new projects",
    "start.demo.label":
      "The demo plant is built: the hall, doors and zones are drawn, the machines are placed one at a time and the dimensions are added",
    "start.demo.hall": "Drawing the hall, {size}",
    "start.demo.zones": "Doors and zones: {doors} doors, {zones} zones",
    "start.demo.machine": "Machine {n} of {total}: {name}",
    "start.demo.dims": "Adding dimensions",
    "start.demo.done": "Done: {machines} machines, {doors} doors, {zones} zones",
    "start.demo.open": "Open the demo",
    "newProject.button": "New project",
    "newProject.empty": "Empty hall",
    "newProject.empty.hint":
      "Start over with an empty hall in standard dimensions.",
    "newProject.template": "From a standard layout",
    "newProject.template.hint":
      "Pick a ready-made line or the demo plant on the start page.",
    "newProject.safe": "What you have open is saved and can be brought back.",
    "newProject.started": "New project started.",
    "newProject.previousSaved": "“{name}” is saved and can be brought back.",
    "hallShape.title": "Hall shape",
    "hallShape.rect": "Rectangular hall",
    "hallShape.rect.short": "Rectangle",
    "hallShape.L": "L-shaped hall",
    "hallShape.L.short": "L",
    "hallShape.U": "U-shaped hall",
    "hallShape.U.short": "U",
    "hallShape.T": "T-shaped hall",
    "hallShape.T.short": "T",
    "hallShape.chamfer": "Hall with a cut corner",
    "hallShape.chamfer.short": "Cut corner",
    "hallShape.a": "Cut-out length m",
    "hallShape.b": "Cut-out width m",
    "hallShape.turn": "Turn",
    "hallShape.turnHint": "Move the cut-out to the next corner or side",
    "hallShape.help":
      "The cut-out follows when the hall dimensions change. Drag the grey area in the plan to fine-tune it.",
    "hallShape.rectHelp":
      "Choose L, U or T for a hall that isn't rectangular, or cut corner for an angled wall in a corner.",
    "rail.compact": "Icons only",
    "rail.expand": "Show names",
    "check.title": "Check before you send",
    "check.hall": "Hall: {l} × {w} m",
    "check.product": "Packages: {l} m, {rate} pkg/h",
    "check.machines": "{count} machines in the line",
    "check.noMachines": "No machines in the line",
    "check.errors": "{count} errors in the layout",
    "check.noErrors": "No errors in the layout",
    "check.change": "Change",
    "check.add": "Add",
    "check.show": "Show",
    "check.warnings":
      "{count} warnings are included. They do not stop you from sending; the sales engineer will look at them.",
    "quote.request": "Request a quote",
    "quote.update": "Send an update",
    "quote.fixFirst": "Fix the errors first",
    "quote.addFirst": "Add a machine first",
    "quote.viewSheet": "View the quote basis",
    "quote.sentNote":
      "Sent {date}, reference {reference}. If you change something you can send an update.",
    "submit.needNoErrors": "a layout without errors",
    "submit.attached":
      "Included automatically: the floor plan, the machine list with {machines} machines, the zones and your notes. The sales engineer opens the same drawing you see.",
    "submit.updateTitle": "Send an update",
    "submit.thanksTitle": "Thank you, we have received your request",
    "submit.refLine": "Reference ",
    "submit.step.received": "Received",
    "submit.step.review": "A sales engineer reviews the drawing",
    "submit.step.reviewHint": "We will get in touch if anything is unclear.",
    "submit.step.offer": "You receive a price proposal by email",
    "submit.step.offerHint":
      "The project stays here. Change it and send an update whenever you like.",
    "submit.cancel": "Cancel",
  },

  de: {
    "top.project": "Projekt",
    "top.projectName": "Projektname",
    "top.questions": "Fragen",
    "top.undo": "Rückgängig (Strg+Z)",
    "top.redo": "Wiederholen (Strg+Umschalt+Z)",
    "top.view": "Ansicht",
    "top.view.plan": "Grundriss",
    "top.view.model": "Modell",
    "top.language": "Sprache",
    "top.history": "Verlauf",
    "top.historyTitle":
      "Was im Projekt geschehen ist: Unterlagen, Fragen, Änderungen",
    "top.admin": "Admin",
    "top.myProposals": "Meine Entwürfe",
    "top.logIn": "Anmelden",
    "top.logOut": "Abmelden",
    "role.customer": "Kunde",
    "role.sales": "Vertrieb",
    "role.admin": "Admin",

    "onboarding.kicker": "Digitale Vorstudie in 15 Minuten",
    "onboarding.title": "Bauen Sie Ihre Anlage",
    "onboarding.lead":
      "Ziehen Sie die gewünschten Maschinen herein, stellen Sie sie an ihren Platz und sehen Sie die Anlage im Grundriss und in 3D entstehen. Die Maße stammen von den Maschinen selbst und werden gegen ein Regelwerk geprüft. Zum Bauen ist keine Anmeldung nötig.",
    "onboarding.template.title": "Mit einer Vorlage beginnen",
    "onboarding.template.body":
      "Vier gängige Paketförderlinien als Ausgangspunkt, frei anpassbar.",
    "onboarding.template.meta": "Am schnellsten",
    "onboarding.scratch.title": "Von Grund auf bauen",
    "onboarding.scratch.body":
      "Leere Fläche, volle Kontrolle über Maschinen und Reihenfolge.",
    "onboarding.scratch.meta": "Wenn Sie wissen, was Sie wollen",
    "onboarding.templates": "Vorlagen",
    "onboarding.machineCount": "{count} Maschinen",
    "onboarding.continue": "Weiter zum Konfigurator",
    "onboarding.disclaimer":
      "Prototyp mit Platzhalterdaten. Die Preise sind erfunden.",

    "sidebar.machines": "Maschinen",
    "sidebar.search": "Maschine suchen…",
    "sidebar.addHint":
      "Ziehen Sie die Maschine an ihren Platz oder klicken Sie, um sie auf freier Fläche abzulegen.",
    "sidebar.line": "Die Linie",
    "sidebar.count": "{count}",
    "sidebar.flow": "Fluss",
    "sidebar.flowHint":
      "Die Maschinen stehen dort, wo Sie sie hinstellen. Die Pfeile in der Zeichnung zeigen, auf welcher Seite jede Maschine Pakete aufnimmt und weitergibt — sie verbinden nichts, sie sagen nur, was die Maschine kann.",

    "cad.plan": "Grundriss",
    "cad.zones": "Zonen anzeigen",
    "cad.snap": "Raster {mm} mm",
    "cad.turn": "Um 90° drehen (Umschalt für die Gegenrichtung, oder Taste R)",
    "cad.fit": "Einpassen",

    "inspector.title": "Inspektor",
    "inspector.collapse": "Einklappen ›",
    "inspector.rotation": "Drehung",
    "inspector.turnCw": "Um 90° im Uhrzeigersinn drehen (R)",
    "inspector.turnCcw": "Um 90° gegen den Uhrzeigersinn drehen (Umschalt + R)",
    "inspector.mirror": "Maschine spiegeln",
    "inspector.note": "Notiz",
    "inspector.notePlaceholder":
      "Z. B. vorhandene Maschine, die umgesetzt wird, oder etwas, das der Lieferant wissen muss.",
    "inspector.noteHint":
      "Wird ins Angebot übernommen. Beeinflusst weder Maße noch Preis.",
    "inspector.price": "Preis",
    "inspector.priceOnRequest": "Auf Anfrage bei INKAB",
    "inspector.priceOnRequestHint":
      "Sprechen Sie uns für ein Angebot zur Anlage an.",
    "inspector.options": "Optionen",
    "inspector.variants": "Ausführungen",
    "inspector.nudge": "Feinjustieren",
    "inspector.remove": "Aus der Linie entfernen",
    "inspector.empty": "Wählen Sie eine Maschine oder ein gezeichnetes Objekt.",

    "status.size": "Maße",
    "status.area": "Fläche",
    "status.capacity": "Leistung",
    "status.bottleneck": "Engpass: {name}",
    "status.listPrice": "Listenpreis",
    "status.priceRange": "Preisspanne",
    "status.noIssues": "Keine Beanstandungen",
    "status.errors": "{count} Fehler",
    "status.warnings": "{count} Warnungen",
    "status.errorsAndWarnings": "{errors} Fehler, {warnings} Warn.",

    "sidebar.hall": "Halle und Zonen",
    "sidebar.length": "Länge",
    "sidebar.width": "Breite",
    "sidebar.height": "Höhe",
    "sidebar.tools": "Zeichenwerkzeuge",
    "sidebar.drawHint":
      "Ziehen Sie Maschinen, Zonen und Wände in der Ansicht. Raster {mm} mm. Drehen mit R oder mit dem Griff am ausgewählten Objekt.",
    "sidebar.noMatch": "Keine Maschine passt zur Suche.",
    "sidebar.lineEmpty":
      "Die Linie ist leer. Fügen Sie oben eine Maschine hinzu.",
    "sidebar.product": "Das Paket",
    "sidebar.packageLength": "Paketlänge",
    "sidebar.widthMin": "Kleinste Holzbreite",
    "sidebar.widthMax": "Größte Holzbreite",
    "sidebar.target": "Sollleistung",
    "sidebar.quote": "Angebot",
    "sidebar.share": "Freigabelink kopieren",
    "sidebar.shareCopied": "Link kopiert",
    "sidebar.shareLong":
      "Der Link ist lang geworden. Senden Sie ihn als klickbaren Link — manche E-Mail-Programme brechen lange Adressen um, dann lässt er sich nicht öffnen.",
    "sidebar.shareCopy": "Link kopieren:",
    "tool.select": "Auswählen",
    "tool.wall": "Wand",
    "tool.door": "Tor",
    "tool.zone": "Zone",

    "sidebar.addZone": "{zone} hinzufügen",
    "sidebar.drawnCount": "{count} gezeichnete Objekte",
    "sidebar.clear": "Löschen",
    "common.remove": "Entfernen",
    "zone.truck": "Staplergasse",
    "zone.truck.hint":
      "Ziehen Sie ein Rechteck dort, wo der Stapler fährt oder abholt. Die Fläche bleibt frei und gilt in den Regeln als Staplergasse.",
    "zone.nogo": "Sperrfläche",
    "zone.nogo.hint":
      "Ziehen Sie ein Rechteck über alles, was frei bleiben muss: eine Stütze, eine Treppe, einen Kanal im Boden.",
    "zone.storage": "Lagerfläche",
    "zone.storage.hint":
      "Stapelplatz, Puffer oder Zwischenlager. Die Fläche gehört dem Kunden, und keine Maschine soll darin stehen.",
    "zone.operator": "Bedienplatz",
    "zone.operator.hint":
      "Wo jemand steht und arbeitet: Pult, Steuerstand, Kontrollplatz. Muss frei bleiben.",
    "zone.service": "Servicefläche",
    "zone.service.hint":
      "Platz für die Wartung: Messerwechsel, Welle herausziehen, Zugang mit dem Kran.",
    "zone.electrical": "Schaltschrank",
    "zone.electrical.hint":
      "Schaltanlage, Steuerschrank oder Umrichter. Muss frei stehen und ohne Klettern erreichbar sein.",
    "zone.foundation": "Fundament",
    "zone.foundation.hint":
      "Grube, Fundament oder verstärkter Boden. Hier darf eine Maschine stehen — dafür ist die Fläche da.",
    "zone.other": "Eigene Zone",
    "zone.other.hint":
      "Eine Markierung mit eigenem Namen. Sie erscheint im Plan und im Angebot, warnt aber nie.",
    "inspector.drawn": "Gezeichnetes Objekt",
    "inspector.zoneKind": "Zonenart",
    "inspector.name": "Name",
    "inspector.nothing":
      "Nichts ausgewählt. Klicken Sie ein Objekt in der Ansicht oder in der Linienliste an.",
    "inspector.posX": "Position X",
    "inspector.posY": "Position Y",
    "inspector.lengthX": "Länge (X)",
    "inspector.widthY": "Breite (Y)",
    "inspector.height": "Höhe",
    "inspector.turn90": "Um 90° drehen",
    "inspector.mirrorHint":
      "Spiegelt die Maschine quer zum Fluss, sodass das Pult auf der anderen Seite steht (S)",
    "inspector.mirrored": "Gespiegelt",
    "inspector.mirrorDo": "Spiegeln",
    "cad.mirror": "Maschine spiegeln (S)",
    "submit.title": "Angebot anfordern",
    "submit.identify":
      "Wir müssen wissen, wer fragt, um antworten zu können. Tragen Sie unten Name und E-Mail ein, oder",
    "submit.logIn": "melden Sie sich an",
    "submit.signedIn":
      "Wird gesendet als {name}. Ändern Sie die Angaben unten, wenn jemand anderes die Antwort bekommen soll.",
    "submit.emptyLine":
      "Die Planung enthält keine Maschine. Fügen Sie im Schritt Die Anlage mindestens eine hinzu, bevor Sie senden.",
    "submit.missing": "Es fehlt: {what}.",
    "submit.needMachine": "mindestens eine Maschine",
    "submit.needName": "Ihr Name",
    "submit.needEmail": "eine gültige E-Mail-Adresse",
    "submit.close": "Schließen",
    "submit.lead":
      "Planung {reference} mit {machines} Maschinen geht an INKAB: Maschinenliste, Grundrissplan, Zonen und Ihre Notizen. Wir melden uns mit einem Preisvorschlag.",
    "submit.name": "Ihr Name",
    "submit.email": "E-Mail",
    "submit.company": "Unternehmen",
    "submit.phone": "Telefon",
    "submit.message": "Nachricht",
    "submit.messagePlaceholder":
      "Etwas, das wir wissen sollten? Wann die Anlage stehen soll, was bereits vorhanden ist, wo Sie unsicher sind.",
    "submit.send": "Anfrage senden",
    "submit.sending": "Wird gesendet…",
    "submit.privacy":
      "Wir verwenden die Angaben, um Ihre Anfrage zu beantworten, sonst nichts. Ein Konto ist nicht nötig.",
    "submit.thanks":
      "Danke — Planung {reference} ist eingegangen. Wir melden uns bei Ihnen.",
    "submit.next":
      "Mehr ist von Ihnen nicht nötig. Speichern Sie gern das PDF, dann haben Sie dieselbe Planung wie wir.",
    "submit.notPersisted":
      "Die Planung ist angekommen, aber dieser Server speichert sie nicht über einen Neustart hinaus. Laden Sie das PDF herunter und senden Sie es mit, damit nichts verloren geht.",
    "submit.done": "Fertig",
    "submit.failed":
      "Der Server antwortete {status}. Die Planung wurde nicht gesendet.",
    "submit.offline":
      "Das Netzwerk antwortete nicht. Die Planung wurde nicht gesendet.",
    "submit.logged": "Angebot {reference} an INKAB gesendet",
    "area.zones.kind": "Zonenart",
    "area.zones.kindHelp":
      "Was die Fläche ist, entscheidet, was das Regelwerk dazu sagt. Eine Staplergasse muss frei bleiben, in einer Sperrfläche darf keine Maschine stehen, ein Fundament ist das Gegenteil — dort gehört eine Maschine hin.",
    "tool.measure": "Messen",
    "tool.wallHint":
      "Ziehen Sie in Richtung der Wand. Sie rastet auf der nächsten Achse ein und wird {mm} mm dick.",
    "tool.doorHint":
      "Ziehen Sie dort, wo das Tor sitzt, in x- oder y-Richtung. Rastet auf der nächsten Achse ein.",
    "tool.truckHint":
      "Ziehen Sie ein Rechteck dort, wo der Stapler fährt oder abholt. Das kann eine ganze Gasse oder nur eine Abholzone sein.",
    "tool.nogoHint": "Ziehen Sie ein Rechteck, um eine Fläche zu sperren.",
    "tool.measureHint":
      "Zwischen zwei Punkten ziehen, um zu messen. Das Ende rastet an Ecken ein, und die Linie rastet bei 0, 45 und 90 Grad ein, wenn sie nahe dran ist. Umschalt halten, um den Winkel immer zu sperren.",
    "inspector.aux": "Nebenobjekt",
    "inspector.catalogue": "Katalog",
    "inspector.pos": "Position",
    "inspector.dims": "Maße L×B×H",
    "inspector.position": "Position X, Y",
    "inspector.capacity": "Leistung",
    "inspector.power": "Leistungsaufnahme",
    "inspector.air": "Druckluft",
    "inspector.pit": "Grube",
    "inspector.lead": "Lieferzeit",
    "inspector.clearance": "Maschinenfreiraum",
    "inspector.unverified":
      "Die Maße sind geschätzt und nicht gegen Zeichnungen geprüft.",
    "inspector.product": "Produktinformation",
    "inspector.settings": "Einstellungen",
    "inspector.variant": "Ausführung",
    "inspector.stepDownload": "STEP herunterladen",
    "inspector.stepLogin":
      "STEP-Dateien erfordern eine Anmeldung. Der Prototyp liefert keine CAD-Dateien.",
    "inspector.stepMissing":
      "{file} ist im Prototyp nicht enthalten. Im Betrieb erhalten Sie einen signierten, protokollierten Download.",
    "dialog.close": "Schließen",
    "auth.email": "E-Mail",
    "auth.password": "Passwort",
    "auth.name": "Name",
    "auth.company": "Firma",
    "auth.failed": "Der Server war nicht erreichbar.",
    "quote.yes": "Ja",
    "quote.no": "Nein",
    "auth.register": "Konto erstellen",
    "auth.minPassword": "Mindestens 8 Zeichen.",
    "auth.busy": "Bitte warten…",
    "auth.cancel": "Abbrechen",
    "auth.missing": "Bitte E-Mail und Passwort eingeben.",
    "auth.wrong": "Falsche E-Mail-Adresse oder falsches Passwort.",
    "auth.invalid":
      "Bitte Angaben prüfen: gültige E-Mail, Name und ein Passwort mit mindestens 8 Zeichen.",
    "auth.taken": "Diese E-Mail-Adresse ist bereits registriert.",
    "auth.error": "Etwas ist schiefgelaufen.",
    "auth.note":
      "Ein Konto wird benötigt, um Projekte zu speichern, Preise zu sehen und Unterlagen herunterzuladen.",

    /* Regelverket */
    "rule.reversed.t": "Maschine steht falsch herum",
    "rule.reversedOut.d":
      "Der Ausgang von {a} trifft auf den Ausgang von {b}. Eine der Maschinen ist um eine halbe Drehung verdreht — drehen Sie sie mit R oder dem Griff, damit die Pakete in die nächste Maschine laufen.",
    "rule.reversedIn.d":
      "Der Eingang von {a} trifft auf den Eingang von {b}. Eine der Maschinen ist um eine halbe Drehung verdreht — drehen Sie sie mit R oder dem Griff.",
    "model.dragHint": "Zum Verschieben ziehen",
    "model.turnLeft": "Gegen den Uhrzeigersinn drehen",
    "model.turnRight": "Im Uhrzeigersinn drehen",
    "model.remove": "Maschine entfernen",
    "model.removeDrawn": "Entfernen",
    "model.drawHint":
      "Auf dem Boden ziehen. Maße und Torabstände zeigt die Planansicht.",
    "model.orbit": "Kamera",
    "model.tiltUp": "Nach oben neigen",
    "model.tiltDown": "Nach unten neigen",
    "model.rotateLeft": "Ansicht nach links drehen",
    "model.rotateRight": "Ansicht nach rechts drehen",
    "model.fit": "Passen",
    "model.zoomIn": "Vergrößern",
    "model.zoomOut": "Verkleinern",
    "model.view.overview": "Übersicht",
    "model.view.top": "Von oben",
    "model.view.infeed": "Von der Einspeisung",
    "model.view.side": "Von der Seite",
    "model.view.outfeed": "Von der Auslagerung",
    "nav.title": "Ihr Projekt",
    "area.hall.title": "Hallenmaße",
    "area.site.title": "Die Halle",
    "area.site.why":
      "Die Maße der Halle, Wände, Tore, Stützen und was bereits in der Halle steht. Alles, was beeinflusst, wo die neuen Maschinen stehen können.",
    "area.plant.title": "Die Anlage",
    "area.plant.why":
      "Ziehen Sie Maschinen aus der Bibliothek oben in die Halle und platzieren Sie sie. Maschinen rasten aneinander ein. Markieren Sie eine Maschine, um sie hier einzustellen.",
    "area.optional": "Optional",
    "area.optionalStep": "Optionaler Schritt",
    "area.stepOf": "Schritt {n} von {total}",
    "area.quote.name": "Projektname",
    "area.quote.nameHelp":
      "Er steht oben im Angebot, benennt die PDF-Datei und ist das, was wir bei der Anfrage sehen.",
    "top.projectNamePlaceholder": "Projekt benennen",
    "top.projectNameHint": "Der Projektname steht oben im Angebot",
    "nav.status.doors": "{count} Tore",
    "nav.status.noMachines": "Noch keine Maschinen",
    "model.note": "Modellansicht, Maße in Metern",
    "model.scaleUnit": "m",
    "model.clearHeight": "lichte Höhe {h} m",
    "area.hall.why":
      "Länge, Breite und lichte Höhe. Alles andere wird an der Halle gemessen, und das Angebot setzt voraus, dass die Anlage hineinpasst.",
    "area.walls.title": "Wände und Tore",
    "area.walls.why":
      "Wo der Stapler ein- und ausfährt, und Wände in der Halle. Die Tore bestimmen, wo Pakete herein- und hinausgehen können.",
    "area.zones.title": "Zonen",
    "area.zones.why":
      "Alles, was Sie in der Halle markieren wollen: Staplergasse, Lagerfläche, Bedienplatz, Schaltschrank, die Säule, die frei bleiben muss. Sie wählen die Zonenart und zeichnen — das Regelwerk weiß, was jede Art bedeutet.",
    "area.machines.title": "Maschinenkatalog",
    "area.machines.why":
      "Ziehen Sie die Maschinen an ihren Platz, im Grundriss oder in der Modellansicht. Jede Maschine wird eine Zeile im Angebot.",
    "area.line.title": "Maschinen in der Linie",
    "area.line.why":
      "Ihre Auswahl in Flussreihenfolge und was das Regelwerk dazu sagt. Fehler müssen behoben werden, bevor das Angebot sinnvoll ist.",
    "area.product.title": "Paket und Leistung",
    "area.product.why":
      "Paketmaße und -gewicht, Holzbreite und Pakete pro Stunde. Geben Sie sie vor der Maschinenwahl an: Die Regeln prüfen die Maschinen anhand dieser Werte, und die Länge der Förderer folgt dem Paket.",
    "area.quote.title": "Angebotsunterlage",
    "area.quote.why":
      "Prüfen Sie die Unterlage und senden Sie sie an INKAB. Der Vertrieb öffnet dieselbe Zeichnung, die Sie sehen.",
    "area.collapse": "Seitenleiste einklappen (F)",
    "area.panel": "Leiste",
    "area.next": "Weiter: {title}",
    "area.previous": "Zurück",
    "area.remove": "Entfernen",
    "area.tools": "Werkzeuge",
    "area.hall.size": "Maße",
    "area.hall.heightTitle": "Lichte Höhe",
    "area.hall.heightHelp":
      "Die niedrigste Höhe unter Dach, Trägern oder Kranbahnen. Das Regelwerk warnt, wenn eine Maschine höher ist.",
    "area.walls.list": "Tore und Wände",
    "area.walls.empty":
      "Noch keine Tore oder Wände. Wählen Sie Tor zeichnen und ziehen Sie entlang der Hallenkante.",
    "area.zones.list": "Gezeichnete Zonen",
    "area.zones.empty":
      "Noch keine Zonen gezeichnet. Wenn keine nötig sind, gehen Sie weiter.",
    "area.line.list": "{count} Maschinen",
    "area.line.empty":
      "Noch keine Maschinen. Öffnen Sie den Maschinenkatalog und ziehen Sie die erste hinein.",
    "area.line.check": "Prüfung",
    "area.line.clean": "Das Regelwerk findet keine Probleme.",
    "area.line.issues":
      "Das Regelwerk findet {errors} Fehler und {warnings} Warnungen.",
    "area.line.showIssues": "Hinweise anzeigen",
    "area.product.width": "Holzbreite",
    "area.product.widthHelp":
      "Das schmalste und das breiteste Holz, das gefahren wird. Die Ports der Maschinen müssen den ganzen Bereich abdecken.",
    "area.product.package": "Paket",
    "area.product.height": "Pakethöhe",
    "area.product.weight": "Paketgewicht",
    "area.product.targetHelp":
      "Wie viele Pakete pro Stunde die Linie schaffen soll. Maschinen unter dem Ziel erhalten eine Warnung.",
    "area.quote.summary": "Zusammenfassung",
    "area.quote.machines": "{count} Maschinen",
    "area.quote.hall": "Halle {l} × {w} m",
    "area.quote.errors": "{count} Fehler zu beheben",
    "area.quote.noErrors": "Keine Fehler",
    "area.quote.disclaimer":
      "Preisindikation, kein verbindliches Angebot. Eine reale Anlage erfordert Besichtigung und Konstruktionsprüfung.",
    "nav.status.walls": "{doors} Tore, {walls} Wände",
    "nav.status.zones": "{count} Zonen",
    "nav.status.machines": "{count} Maschinen",
    "nav.status.lineOk": "Keine Hinweise",
    "nav.status.lineIssues": "{errors} Fehler, {warnings} Warnungen",
    "nav.status.quote": "Preis, Zeichnung, Teilen",
    "onboarding.loadingCatalogue":
      "Maschinenkatalog wird geladen — die Vorlage öffnet sich, sobald er da ist.",
    "dim.saved": "Gespeichertes Maß",
    "dim.savedTip":
      "Zum Auswählen klicken. Die Enden des ausgewählten Maßes lassen sich ziehen und rasten an Ecken ein; Umschalt sperrt den Winkel auf 0, 45 oder 90 Grad.",
    "dim.note": "Was wird gemessen?",
    "dim.notePlaceholder": "Z. B. frei zwischen den Säulen",
    "dim.from": "Von",
    "dim.to": "Bis",
    "dim.help":
      "Das Maß erscheint in der Zeichnung, im Angebot und in der DXF-Datei. Es beeinflusst das Layout nicht.",
    "dim.list": "Gespeicherte Maße",
    "dim.listHelp":
      "Messen Sie mit Abstand messen (M) und wählen Sie im erscheinenden Feld Maß speichern, dann bleibt es in der Zeichnung.",
    "dim.empty":
      "Keine gespeicherten Maße. Mit M messen und Maß speichern wählen.",
    "dim.noticeTitle": "Gemessen",
    "dim.saveMeasure": "Maß speichern",
    "dim.discard": "Entfernen",
    "dim.noticeKeys": "Enter speichert, Esc entfernt",
    "dim.full":
      "Die Zeichnung fasst höchstens {max} Maße. Entfernen Sie eines, um ein neues zu speichern.",
    "quote.kicker": "Angebotsunterlage, Entwurf",
    "quote.reference": "Unterlage",
    "quote.date": "Datum",
    "quote.validUntil": "Preisindikation gültig bis",
    "quote.preparedBy": "Erstellt von",
    "quote.customer": "Kunde",
    "quote.company": "Firma",
    "quote.companyPlaceholder": "Firma des Kunden",
    "quote.contact": "Ansprechpartner",
    "quote.contactPlaceholder": "Name beim Kunden",
    "quote.site": "Standort",
    "quote.sitePlaceholder": "Ort oder Sägewerk",
    "quote.yourReference": "Ihre Referenz",
    "quote.yourReferencePlaceholder": "Eigene Projektnummer des Kunden",
    "quote.summary": "Zusammenfassung",
    "quote.totalSize": "Gesamtmaße",
    "quote.floorArea": "Bodenfläche inkl. Gänge",
    "quote.capacity": "Leistung",
    "quote.perHour": "{count} Pakete/h",
    "quote.agreedPrice": "Vereinbarter Preis",
    "quote.price": "Preis",
    "quote.priceByInkab": "Wird von INKAB angegeben",
    "quote.money": "{v} SEK",
    "quote.millions": "{v} Mio. SEK",
    "quote.issuesBoth": "{errors} Fehler und {warnings} Warnungen im Layout.",
    "quote.issuesErrors": "{errors} Fehler im Layout.",
    "quote.issuesWarning": "{warnings} Warnung im Layout.",
    "quote.issuesWarnings": "{warnings} Warnungen im Layout.",
    "quote.issuesMustFix":
      "Die Unterlage kann trotzdem erstellt werden, aber die Fehler müssen vor dem Bau der Anlage behoben werden:",
    "quote.issuesReview":
      "Die Unterlage kann trotzdem erstellt werden, aber die Punkte sollten mit einem Konstrukteur durchgegangen werden:",
    "quote.plan": "Grundriss",
    "quote.planNote": "Maßstab laut Maßstabsleiste, {reference}",
    "quote.planOf": "Grundriss von {name}",
    "quote.machineList": "Maschinenliste",
    "quote.col.pos": "Pos",
    "quote.col.name": "Bezeichnung",
    "quote.col.sku": "Artikel",
    "quote.col.size": "Maße L × B × H",
    "quote.col.options": "Optionen",
    "quote.col.qty": "Anzahl",
    "quote.col.rowPrice": "Positionspreis",
    "quote.emptyLine": "Die Linie ist leer",
    "quote.total.machines": "Maschinen",
    "quote.total.install": "Montage",
    "quote.total.control": "Elektrik und Steuerung",
    "quote.total.freight": "Fracht",
    "quote.listPrice": "Listenpreis",
    "quote.sumExVat": "Summe exkl. MwSt.",
    "quote.margin": "Marge (für Kunden nicht sichtbar)",
    "quote.loginForPrices":
      "Melden Sie sich an, um Listenpreise zu sehen. Ohne Anmeldung wird nur eine Spanne angezeigt.",
    "quote.priceNote":
      "Listenpreis gemäß {book}, exkl. MwSt. Montage und Steuerung sind als Zuschläge enthalten.",
    "quote.priceNoteGuest":
      "Preis wird von INKAB angegeben. Kontaktieren Sie uns für ein Angebot.",
    "quote.adjust.fixed": "Vereinbarter Gesamtpreis",
    "quote.adjust.discount": "Rabatt {percent} %",
    "quote.adjust.other": "Anpassung",
    "quote.technical": "Technische Voraussetzungen",
    "quote.power": "Stromversorgung",
    "quote.air": "Druckluft",
    "quote.none": "Keine",
    "quote.nonePlural": "Keine",
    "quote.pits": "Gruben im Boden",
    "quote.pitCount": "{count} Stk.",
    "quote.clearHeight": "Lichte Deckenhöhe",
    "quote.hall": "Halle",
    "quote.leadTime": "Lieferzeit",
    "quote.weeks": "{count} Wochen",
    "quote.manufacturing": "Fertigung",
    "quote.assembly": "Montage vor Ort",
    "quote.bottleneck": "Engpass",
    "quote.noBottleneck": "Keiner erkannt",
    "quote.basis": "Maße und Holz",
    "quote.assumptions": "Annahmen und Abgrenzungen",
    "quote.draft": "Entwurf",
    "quote.assume.floor":
      "Ebener Betonboden mit mindestens 25 kN/m² Tragfähigkeit, und die bestehende Linie übergibt Pakete in 900 mm Höhe.",
    "quote.assume.truck":
      "Staplergassen und Abholzonen sind die vom Kunden eingezeichneten; keine wird für Sie angenommen.",
    "quote.truck.none":
      "Keine Staplergasse eingezeichnet — der Staplerverkehr wurde also nicht gegen das Layout geprüft.",
    "quote.truck.one":
      "{count} Staplerfläche eingezeichnet, schmalste freie Breite {width} m.",
    "quote.truck.many":
      "{count} Staplerflächen eingezeichnet, schmalste freie Breite {width} m.",
    "quote.assume.dims": "Die Maße stammen aus der Maschinenbibliothek.",
    "quote.assume.unverified":
      "{count} von {total} Maschinen haben geschätzte Maße, die nicht anhand von Zeichnungen geprüft wurden.",
    "quote.assume.verified": "Alle enthaltenen Maschinen haben geprüfte Maße.",
    "quote.assume.unpriced":
      "{count} Maschinen haben keinen Katalogpreis und sind nicht in der Summe enthalten: {names}. Der Preis wird von INKAB genannt.",
    "quote.assume.unpricedOne":
      "{names} hat keinen Katalogpreis und ist nicht in der Summe enthalten. Der Preis wird von INKAB genannt.",
    "quote.assume.excluded":
      "Elektroplanung, Risikobeurteilung, Hallenaufmaß, Fundamentzeichnungen und Bauarbeiten sind nicht enthalten.",
    "quote.assume.vat":
      "Preise verstehen sich exkl. MwSt. und gelten ab Werk, sofern nicht anders vereinbart.",
    "quote.assume.disclaimer":
      "Diese Unterlage wurde vom Konfigurator erstellt und ist eine Preisindikation, kein verbindliches Angebot. Sie wird vor dem Versand vom Vertrieb geprüft. Fragen: {phone}.",
    "quote.footer":
      "Unterlage {reference}, {today}. Preisindikation, kein verbindliches Angebot.",
    "quote.back": "Zurück zur Ansicht",
    "quote.downloadPdf": "PDF herunterladen",
    "quote.submit": "Angebot anfragen",
    "quote.toolbarHint":
      "Das PDF ist für A4 gesetzt und wird über den Druckdialog des Browsers gespeichert. Mit der Anfrage geht die Planung samt Ihren Kontaktdaten an INKAB.",
    "quote.legend.machine":
      "Maschine; die Zahl ist die Position in der Maschinenliste",
    "quote.legend.aux": "Steuerpult und Magazin",
    "quote.legend.zone":
      "Maschinenzone — Freiraum, der freigehalten werden muss",
    "quote.legend.note":
      "Maße in Metern. Die Zeichnung wird aus der Konfiguration erzeugt und ersetzt keine bemaßte Anlagenzeichnung.",
    "csv.length": "Länge (m)",
    "csv.width": "Breite (m)",
    "csv.height": "Höhe (m)",
    "csv.power": "Leistung (kW)",
    "csv.rowPrice": "Positionspreis (SEK)",
    "template.projectName": "{name} — Vorstudie",
    "template.newProject": "Neue Anlage",
    "template.strolinje.name": "Stapelleistenleger – einfach",
    "template.strolinje.desc":
      "Rollenbahn rein, Stapelleistenleger mit Magazin, Leichtpresse, Umreifung und Puffer raus.",
    "template.multilinje.name": "Stapelleistenleger – Multi",
    "template.multilinje.desc":
      "Multi-Stapelleistenleger mit Vakuumheber, hydraulischer Presse und automatischer Umreifung.",
    "template.demo.name": "Demoanlage",
    "template.demo.desc":
      "Eine Halle von 60 × 30 m, die jemand bereits gezeichnet hat: fünfzehn Maschinen an ihrem Platz, drei Tore, fünf Zonen und zwei Maße. Öffnet genau so, wie sie gezeichnet wurde.",
    "template.underslag.name": "Unterlagenlegung",
    "template.underslag.desc":
      "Unterlagenleger mit höhenverstellbarem Förderer, Kantenschutz und Umreifung.",
    "template.komplett.name": "Komplettes Pakethandling",
    "template.komplett.desc":
      "Stapelleistenlegung, Presse, Kantenschutz, Umreifung und Verpackung bis zur Auslagerung.",
    "draw.pickupOutfeed": "Abholzone Auslagerung",
    "draw.pickup": "Abholzone",
    "draw.door": "Tor {letter}",
    "draw.wall": "Wand {n}",

    "diag.title": "Diagnose, {count} Einträge",
    "diag.show": "In der Ansicht zeigen",
    "diag.close": "Schließen",
    "rule.addFix": "{machine} hinzufügen",
    "rule.overlap.t": "Maschinen überlappen",
    "rule.overlap.d": "{a} und {b} überschneiden sich auf {area} m².",
    "rule.service.t": "Servicezone blockiert",
    "rule.service.d":
      "{other} steht in der Servicezone von {machine}. Der Wartungszugang wird schwierig.",
    "rule.clearance.t": "Maschinenfreiraum verletzt",
    "rule.clearance.d":
      "{other} steht im Freiraum um {machine}. Der freie Raum um die Maschine muss eingehalten werden.",
    "rule.clearanceObj.d": "{obj} ragt in den Freiraum um {machine} hinein.",
    "rule.safety.t": "Schutzzone liegt in der Staplergasse",
    "rule.safety.d":
      "Die Schutzzone um {machine} schneidet {aisle}. Ein Stapler kann eine aktive Schutzzone nicht durchfahren.",
    "rule.aisleOut.t": "Die Staplergasse liegt außerhalb der Halle",
    "rule.aisleOut.d": "{aisle} reicht über die Halle von {l} × {w} m hinaus.",
    "rule.aisleNarrow.t": "Die Staplergasse ist schmal",
    "rule.aisleNarrow.d":
      "{aisle} ist an der schmalsten Stelle {w} m. Ein Gegengewichtsstapler mit Paket braucht in der Regel mindestens {min} m.",
    "rule.noAisle.t": "Keine Staplergasse und keine Abholzone",
    "rule.noAisle.d":
      "Zeichnen Sie ein, wo der Stapler fährt und fertige Pakete abholt. Ohne das lassen sich weder Platz noch Zugang prüfen.",
    "rule.auxAisle.t": "{machine} steht in der Staplergasse",
    "rule.auxAisle.d":
      "{machine} steht in {aisle}. Der Stapler kommt nicht vorbei.",
    "rule.magazine.t": "Das Magazin ist nur über die Maschinen erreichbar",
    "rule.magazine.d":
      "Der Stapler muss an {blocking} vorbei, um {magazine} zu füllen.",
    "rule.aisleDoor.t": "Die Staplergasse erreicht kein Tor",
    "rule.aisleDoor.d":
      "{aisle} ist an kein Hallentor angebunden. Prüfen Sie, wie der Stapler hinein- und hinauskommt.",
    "rule.capacity.t": "Die Leistung liegt unter dem Ziel",
    "rule.capacity.d":
      "{machine} schafft {has} Pakete/h, die Linie ist aber auf {target} Pakete/h ausgelegt.",
    "rule.package.t": "Das Paket passt nicht zur Maschine",
    "rule.package.d":
      "Das Paketmaß {label} von {value} m liegt außerhalb von {machine}: {min}–{max} m.",
    "rule.portWidth.t":
      "Der Port deckt nicht den gesamten Holzbreitenbereich ab",
    "rule.portWidth.d":
      "Port {port} an {machine} nimmt {portMin}–{portMax} m auf, die Linie soll aber {prodMin}–{prodMax} m fahren.",
    "rule.weight.t": "Das Paket ist zu schwer",
    "rule.weight.d":
      "{kg} kg übersteigen das Maximum von {max} kg für {machine}.",
    "rule.outsideHall.t": "Die Maschine liegt außerhalb der Halle",
    "rule.outsideHall.d":
      "{machine} liegt außerhalb der Halle von {l} × {w} m.",
    "rule.tooTall.t": "Die Maschine ist höher als die Halle",
    "rule.tooTall.d":
      "{machine} ist {h} m hoch, die lichte Höhe beträgt {clear} m.",
    "rule.hitWall.t": "Die Maschine kollidiert mit einer Wand",
    "rule.hitNogo.t": "Die Maschine steht in einer Sperrfläche",
    "rule.hitObj.d": "{machine} überlappt {obj}.",
    "rule.inAisle.t": "Die Maschine steht in der Staplergasse",
    "rule.inAisle.d":
      "{machine} liegt in {aisle}. Verschieben Sie die Maschine oder zeichnen Sie die Zone neu.",
    "rule.requires.t": "Eine benötigte Maschine fehlt",
    "rule.requires.d": "{machine} benötigt {needs}, um zu funktionieren.",
    "rule.conflict.t": "Die Maschinen lassen sich nicht kombinieren",
    "rule.conflict.d": "{machine} lässt sich nicht mit {other} kombinieren.",
    "rule.unknown.t": "Die Maschine ist nicht im Katalog",
    "rule.unknown.d": "{machine}: {reason}",
    "rule.reasonMissing": "Die Maschine ist nicht im Katalog.",
    "product.length": "Länge",
    "product.width": "Breite",
    "product.height": "Höhe",
    "fallback.withFixes":
      "Der Assistent läuft ohne API-Schlüssel, dies sind also die Vorschläge des Regelwerks selbst — keine KI-Analyse. Das Layout hat {errors} Fehler und {warnings} Warnungen.",
    "fallback.clean":
      "Der Assistent läuft ohne API-Schlüssel. Das Regelwerk findet keine Probleme in diesem Layout.",
    "fallback.noFixes":
      "Der Assistent läuft ohne API-Schlüssel. Das Regelwerk findet {errors} Fehler und {warnings} Warnungen, für keine davon gibt es einen automatischen Vorschlag.",

    /* Guide, tips och start- och slutpunkter */
    "tip.select.title": "Auswählen und verschieben",
    "tip.select.body":
      "Klicken Sie etwas an, um es zu sehen und zu ändern, und ziehen Sie, um es zu verschieben. Umschalt-Klick markiert mehrere, ein über den Boden gezogenes Rechteck umschließt, und ein Doppelklick auf eine Maschine markiert die ganze Linie – dann bewegt sich alles mit einem Zug. Maschinen rasten an Anschlüssen und Kanten ein; Alt gedrückt halten, um nur dem Raster zu folgen. Zonen und Objekte ändern Sie mit den Eckgriffen, Rollenbahnen mit dem Griff am Ende.",
    "tip.select.hint":
      "Klicken zum Auswählen, Umschalt-Klick für mehrere, Rechteck ziehen zum Einrahmen. Doppelklick auf eine Maschine wählt die ganze Linie aus.",
    "tip.wall.title": "Wand zeichnen",
    "tip.wall.body":
      "Trenn- und Innenwände. Ziehen Sie in Richtung der Wand — sie wird automatisch gerade und rastet an benachbarten Wänden ein. Die Außenwände der Halle sind bereits vorhanden.",
    "tip.wall.hint":
      "Von einem Ende zum anderen ziehen. Die Wand wird begradigt und rastet an benachbarten Wänden ein.",
    "tip.door.title": "Tor zeichnen",
    "tip.door.body":
      "Wo der Stapler ein- und ausfährt. Ziehen Sie entlang einer Wand oder der Hallenkante — das Tor wird in die Wand gesetzt, und der Abstand zur nächsten Wand auf beiden Seiten wird beim Ziehen angezeigt.",
    "tip.door.hint":
      "Entlang einer Wand oder der Hallenkante ziehen. Der Abstand zur Wand auf beiden Seiten wird beim Ziehen angezeigt.",
    "tip.zone.title": "Eine Zone zeichnen",
    "tip.zone.body":
      "Eine Fläche, die Sie in der Halle markieren. Die Art wählen Sie im Panel — Staplergasse, Sperrfläche, Lagerfläche, Bedienplatz, Servicefläche, Schaltschrank, Fundament oder eine eigene.",
    "tip.zone.hint": "Ziehen Sie ein Rechteck dort, wo die Zone liegen soll.",

    "tip.measure.title": "Abstand messen",
    "tip.measure.body":
      "Ziehen Sie zwischen zwei Punkten, um den Abstand zu sehen. Das Ende rastet an Ecken von Halle, Wänden, Toren und Maschinen ein, und die Linie rastet bei 0, 45 und 90 Grad ein, wenn sie nahe dran ist. Loslassen, optional notieren, was gemessen wird, und Maß speichern wählen, dann bleibt es in der Zeichnung.",
    "tip.measure.hint":
      "Zwischen zwei Punkten ziehen. Das Ende rastet an Ecken ein, ein Quadrat zeigt das an. Die Linie rastet bei 0, 45 und 90 Grad ein; Umschalt halten, um sie immer zu sperren. Nach dem Loslassen können Sie einen Kommentar schreiben und Maß speichern oder Entfernen wählen.",
    "tip.zones.body":
      "Zeigt die gestrichelten Flächen um die Maschinen: Freiraum, Serviceflächen und Schutzzonen, die frei bleiben müssen. Eine Legende erscheint unten links im Plan.",
    "cad.hallResize.title": "Hallenfläche ändern",
    "cad.hallResize.body":
      "Ziehen Sie an Kante oder Ecke. Das Maß wird beim Ziehen angezeigt und kann unter Halle und Zonen auch exakt eingegeben werden.",
    "cad.drawn.wall":
      "Zum Verschieben ziehen. Auswählen, um Länge, Höhe zu ändern oder zu löschen.",
    "cad.drawn.door":
      "Entlang der Wand ziehen, um das Tor zu verschieben — der Abstand zu den Wänden auf beiden Seiten wird beim Ziehen angezeigt.",
    "cad.drawn.truck":
      "Die Fläche des Staplers. Maschinen bleiben fern. Zum Verschieben ziehen.",
    "cad.drawn.nogo":
      "Hier darf nichts stehen. Das Regelwerk warnt, wenn eine Maschine hier landet. Zum Verschieben ziehen.",
    "guide.kicker": "Erste Schritte",
    "guide.progress": "{done} von {total} Schritten erledigt",
    "guide.close": "Schließen",
    "guide.closeTip":
      "Die Anleitung lässt sich unten links mit Erste Schritte wieder öffnen.",
    "guide.openTip":
      "Die Schritte zum Zeichnen der Halle und Aufbau der Anlage anzeigen.",
    "guide.next": "Weiter",
    "guide.nextStep": "Nächster Schritt: {title}",
    "guide.hall.title": "Hallenfläche festlegen",
    "guide.hall.why":
      "Alles andere wird an der Halle gemessen: wo die Wände verlaufen, wo Maschinen stehen dürfen und ob der Stapler herumkommt.",
    "guide.hall.drag":
      "Oder ziehen Sie direkt in der Zeichnung an rechter Kante, Unterkante oder Ecke der Halle.",
    "guide.hall.ok": "Maße stimmen",
    "guide.doors.title": "Tore einzeichnen",
    "guide.doors.why":
      "Die Tore sind dort, wo der Stapler ein- und ausfährt. Sie bestimmen, wo Pakete hereinkommen und hinausgehen können.",
    "guide.doors.body":
      "Ziehen Sie entlang der Hallenkante oder einer Wand. Der Abstand zur nächsten Wand auf beiden Seiten wird beim Ziehen und beim späteren Verschieben angezeigt.",
    "guide.doors.none": "Keine Tore",
    "guide.zones.title": "Sperr- und Staplerzonen markieren",
    "guide.zones.why":
      "Säulen, Treppen und Schaltschränke dürfen nicht überbaut werden, und der Stapler braucht seine Gasse. Das Regelwerk prüft beides.",
    "guide.zones.pickup": "+ Abholzone",
    "guide.zones.pickupTip":
      "Legt eine Abholzone an der Auslagerung der Anlage an, auf der Seite, von der der Stapler abholt. Danach verschieben oder ändern.",
    "guide.zones.none": "Nicht nötig",
    "guide.points.title": "Start und Ende markieren",
    "guide.points.why":
      "Wo die Pakete hereinkommen und wo sie hinausgehen. Neue Maschinen werden am Startpunkt platziert.",
    "guide.points.body":
      "Ziehen Sie START in der Zeichnung und schreiben Sie, warum er dort liegt. Gibt es mehrere mögliche Lagen, fügen Sie weitere Punkte mit einer Begründung hinzu.",
    "guide.points.ok": "Genügt so",
    "guide.machines.title": "Maschinen hineinziehen",
    "guide.machines.why":
      "Die Maschinen stehen, wo Sie sie abstellen. Ziehen Sie sie aus dem Katalog links, oder klicken Sie, um sie am Startpunkt zu platzieren.",
    "guide.quote.title": "Angebotsunterlage erstellen",
    "guide.quote.why":
      "Preis, Zeichnung und Maschinenliste in einem teilbaren Dokument.",
    "guide.quote.go": "Angebotsunterlage zusammenstellen",
    "rail.tools": "Werkzeuge",
    "rail.layers": "Anzeigen",
    "rail.zones": "Maschinenzonen",
    "rail.flow": "Flussrichtung",
    "cad.flow": "Flussrichtung anzeigen",
    "tip.flow.body":
      "Ein Pfeil durch jede Maschine, vom Einlauf zum Auslauf, damit Sie sehen, in welche Richtung die Pakete durch die Linie laufen. Taste P.",
    "tool.object": "Objekt",
    "tip.object.title": "Objekte platzieren",
    "tip.object.body":
      "Stapler, Personal, Werkbänke, Stützen, Palettenregale und Maschinen, die bereits in der Halle stehen. Klicken Sie, um ein Objekt in seiner üblichen Größe zu platzieren, oder ziehen Sie für eigene Maße. Objekte erscheinen nicht in der Maschinenliste des Angebots.",
    "tip.object.hint":
      "Klicken zum Platzieren, ziehen für eigene Maße. Das Werkzeug bleibt aktiv, bis Sie Esc drücken.",
    "object.truck": "Stapler",
    "object.truck.hint":
      "Ein Gegengewichtsstapler mit Gabeln, 3,6 × 1,3 m. Zeigt, wo der Stapler arbeitet; er sperrt die Fläche nicht.",
    "object.person": "Personal",
    "object.person.hint":
      "Ein Bediener oder anderes Personal. Zeigt, wo Menschen stehen und sich bewegen; sperrt die Fläche nicht.",
    "object.bench": "Werkbank",
    "object.bench.hint":
      "Eine Werkbank oder ein Tisch, 2,0 × 0,8 m. Wo die Bank steht, kann keine Maschine stehen.",
    "object.pillar": "Stütze",
    "object.pillar.hint":
      "Eine Stütze des Hallentragwerks, 0,5 × 0,5 m. Klicken Sie an jede Stützenposition. Eine Maschine kann nicht in einer Stütze stehen.",
    "object.rack": "Palettenregal",
    "object.rack.hint":
      "Ein Palettenregal oder anderes Lagerregal, 2,7 × 1,1 m. Eine Maschine kann nicht im Regal stehen.",
    "object.existing": "Vorhandene Maschine",
    "object.existing.hint":
      "Eine Maschine oder Ausrüstung, die bereits in der Halle steht und bleibt. Ziehen Sie sie in ihren Maßen auf und benennen Sie sie im Panel. Neue Maschinen dürfen nicht darin stehen.",
    "zone.outside": "Außerhalb der Halle",
    "zone.outside.hint":
      "Ein Teil des Rechtecks, der kein Boden ist: So wird eine L- oder U-förmige Halle gezeichnet. Hier dürfen keine Maschinen stehen.",
    "zone.angled": "Schräge Wand",
    "zone.angled.hint":
      "Eine abgeschnittene Ecke: die Fläche außerhalb einer schrägen Wand. Ziehen Sie ein Rechteck in die Ecke; die Diagonale wird zur Wand. Mit R drehen, wenn die falsche Ecke schräg ist.",
    "cad.drawn.zone":
      "Ziehen zum Verschieben. Auswählen, um Art, Maße zu ändern oder zu entfernen.",
    "cad.drawn.object":
      "Ziehen zum Verschieben. Auswählen, um Art, Maße zu ändern oder zu entfernen.",
    "rule.hitObject.t": "Die Maschine steht in einem Objekt",
    "rule.tooShort.t": "Die Maschine ist kürzer als das Paket",
    "rule.tooShort.d":
      "{machine} ist {has} m lang, aber die Pakete sind {pkg} m, und die Maschine muss mindestens {need} m lang sein. Wählen Sie eine längere Ausführung oder klicken Sie auf Länge an Paket anpassen.",
    "inspector.objectKind": "Objektart",
    "inspector.selectLine": "Ganze Linie auswählen",
    "inspector.packageNeeds": "Das Paket erfordert",
    "inspector.fitPackage": "Länge an Paket anpassen",
    "list.title": "Objekte im Layout",
    "list.machine": "Maschine",
    "list.kind.wall": "Wand",
    "list.kind.door": "Tor",
    "list.kind.zone": "Zone",
    "list.kind.object": "Objekt",
    "list.kind.dimension": "Maß",
    "list.machines": "Maschinen",
    "list.walls": "Wände und Tore",
    "list.zones": "Zonen",
    "list.objects": "Weitere Objekte",
    "list.dimensions": "Maße",
    "list.selectAll": "Alle auswählen",
    "list.empty":
      "Noch nichts im Layout. Was Sie zeichnen und hineinziehen, erscheint hier.",
    "list.doubleClick": "Doppelklick wählt die ganze Linie aus",
    "list.hasError": "Hat Fehler zu beheben",
    "list.hasWarning": "Hat Warnungen",
    "list.keys":
      "Umschalt-Klick wählt mehrere aus. Doppelklick auf eine Maschine wählt die ganze Linie aus. Ziehen Sie ein Rechteck im Plan, um einzurahmen.",
    "multi.title": "{count} ausgewählt",
    "multi.help":
      "Ziehen Sie eines der ausgewählten Objekte, um alles auf einmal zu verschieben, oder nutzen Sie die Pfeiltasten (Umschalt für einen Meter). R dreht, Entf löscht, Strg+D kopiert.",
    "multi.turnCcw": "Gegen den Uhrzeigersinn drehen",
    "multi.turnCw": "Im Uhrzeigersinn drehen",
    "multi.duplicate": "Auswahl kopieren",
    "multi.remove": "{count} Objekte entfernen",
    "area.objects.title": "Stützen und Bestand",
    "nav.status.objects": "{count} Objekte",
    "area.objects.kind": "Objektart",
    "area.objects.why":
      "Was in der Halle steht, aber keine neue Maschine ist: Stützen, Palettenregale, Werkbänke, Maschinen, die bleiben — und Stapler und Personal, um zu sehen, wie sie sich um die Linie bewegen.",
    "area.objects.how":
      "Klicken Sie in den Plan, um das Objekt zu platzieren, oder ziehen Sie ein Rechteck für eigene Maße. Das Werkzeug bleibt aktiv, damit Sie eine Reihe Stützen setzen können.",
    "area.objects.list": "Platzierte Objekte",
    "area.objects.empty":
      "Noch keine Objekte. Wählen Sie oben eine Art und klicken Sie in den Plan.",
    "area.underlay.title": "Grundriss als Unterlage",
    "area.underlay.on": "Eingefügt",
    "area.underlay.off": "Keiner",
    "area.underlay.why":
      "Legen Sie ein Bild oder PDF des Hallengrundrisses unter das Layout. Schräge Wände, Stützen und vorhandene Maschinen sind sofort sichtbar, und Sie zeichnen darüber ein, was geprüft werden soll — eine schräge Wand, die Stützen, was bleibt.",
    "area.underlay.pick": "Grundriss wählen",
    "area.underlay.loading": "Zeichnung wird gelesen …",
    "area.underlay.error":
      "Die Datei konnte nicht gelesen werden. Verwenden Sie ein Bild (png, jpg) oder ein PDF.",
    "area.underlay.width": "Breite",
    "area.underlay.scaleHelp":
      "Maßstab: Geben Sie an, wie breit die Zeichnung in Wirklichkeit ist. Messen Sie eine bekannte Wand auf der Zeichnung mit dem Messwerkzeug und passen Sie die Breite an, bis das Maß stimmt.",
    "area.underlay.opacity": "Sichtbarkeit",
    "area.underlay.fit": "In die Hallenecke legen",
    "area.underlay.private":
      "Die Zeichnung wird nur in Ihrem Browser gespeichert. Sie ist weder im Freigabelink noch im Angebot enthalten.",
    "diag.titleShort": "Beanstandungen",
    "diag.dragHint":
      "Am Titel ziehen, um die Liste zu verschieben. Doppelklick klappt sie ein.",
    "diag.resetPos": "Zurück in die Ecke",
    "diag.collapse": "Einklappen",
    "diag.expand": "Ausklappen",
    "diag.errorsHead": "Fehler – müssen behoben werden ({count})",
    "diag.warningsHead": "Warnungen – sollten geprüft werden ({count})",
    "diag.infoHead": "Information ({count})",
    "quote.pitsHint":
      "Maschinen, die im Boden versenkt stehen, etwa Hubtische und manche Förderer, brauchen eine gegossene Grube im Beton. Die Anzahl der Gruben bestimmt die Bodenarbeiten in der Halle.",
    "legend.zones.title": "Maschinenzonen",
    "legend.zones.clearance": "Freiraum:",
    "legend.zones.clearance.d":
      "Abstand um die Maschine, der von anderer Ausrüstung frei bleiben muss.",
    "legend.zones.service": "Servicefläche:",
    "legend.zones.service.d": "Platz für Wartung, Befüllung und Bediener.",
    "legend.zones.safety": "Schutzzone:",
    "legend.zones.safety.d":
      "Während des Betriebs darf sich hier niemand aufhalten.",
    "legend.zones.pit": "Grube:",
    "legend.zones.pit.d": "Die Maschine steht versenkt im Boden.",
    "legend.zones.toggle": "Zonen mit G ausblenden.",
    "ai.prompt.shorter": "Layout optimieren, damit sie kürzer wird",
    "ai.prompt.warnings": "Warum bekomme ich diese Warnungen?",
    "ai.prompt.otherSide":
      "Was passiert, wenn der Stapler von der anderen Seite kommt?",
    "ai.filePrompt.drawHall": "Halle nach dieser Zeichnung anlegen",
    "ai.filePrompt.buildLine": "Linie nach diesem Ablauf aufbauen",
    "ai.filePrompt.describe": "Was siehst du auf dem Bild?",
    "ai.serverStatus": "Der Server antwortete mit {status}.",
    "ai.offline": "Das Netzwerk hat nicht geantwortet.",
    "ai.unavailable":
      "Der Assistent ist vorübergehend nicht verfügbar. Das Werkzeug funktioniert auch ohne ihn.",
    "ai.placeholder": "Fragen zu Aufstellung, Kapazität oder Preis…",
    "ai.filePlaceholder": "Was soll ich mit der Datei machen?",
    "ai.variantCount": "{count} Vorschläge",
    "ai.title": "Assistent",
    "ai.noApiKey": "Kein API-Schlüssel",
    "ai.queued":
      "Die Unterlagen sind übermittelt. Oben links erscheint eine Meldung, sobald der Vorschlag steht — zeichne in der Zwischenzeit weiter.",
    "ai.scaleUnverified":
      "Der Maßstab ist nicht belegt: Der Assistent hat auf der Zeichnung kein Maß zum Skalieren gefunden, die Hallenmaße sind also geschätzt. Gib ein bekanntes Maß ein, dann rechnet er neu.",
    "ai.noAnswer": "Der Assistent hat ohne Antwort aufgehört.",
    "ai.noAnswerMaxRounds":
      "Der Assistent hat ohne Antwort aufgehört — er hat die Grenze von {rounds} Arbeitsrunden erreicht.",
    "ai.noTools": "Es wurden keine Werkzeuge aufgerufen.",
    "ai.thinking": "Denkt nach…",
    "ai.slowHint":
      "Unterlagen zu lesen dauert. Beim nächsten Mal kannst du Im Hintergrund erstellen wählen und währenddessen weiterzeichnen.",
    "ai.attachLabel": "Zeichnung oder Bild anhängen",
    "ai.attachTitle":
      "Hallenzeichnung oder Bild des Ablaufs anhängen (png, jpg, pdf)",
    "ai.reading": "Wird gelesen…",
    "ai.attach": "Anhängen",
    "ai.backgroundTitle":
      "Der Assistent arbeitet im Hintergrund und meldet sich, wenn der Vorschlag steht",
    "ai.background": "Im Hintergrund erstellen",
    "ai.send": "Senden",
    "ai.previewing":
      "Vorschau von „{name}“. Klicke erneut auf Vorschau, um zurückzugehen.",
    "ai.variant.unchanged": "Unverändert ({value})",
    "ai.variant.length": "Länge {diff}",
    "ai.variant.capacity": "Kapazität {diff}",
    "ai.variant.issues": "Hinweise {before} → {after}",
    "ai.variant.showing": "Angezeigt",
    "ai.variant.preview": "Vorschau",
    "ai.variant.apply": "Übernehmen",
    "ai.tool.get_machine_library": "Maschinenbibliothek",
    "ai.tool.get_current_layout": "Layoutprüfung",
    "ai.tool.add_machine": "fügt Maschine hinzu",
    "ai.tool.remove_machine": "entfernt Maschine",
    "ai.tool.set_hall": "Hallenmaße",
    "ai.tool.estimate_price": "Preisberechnung",
    "ai.tool.clear_line": "leert die Linie",
    "ai.tool.draw_hall": "zeichnet die Halle",
    "ai.tool.propose_variant": "speichert Vorschlag",
    "draftJob.offline":
      "Das Netzwerk hat nicht geantwortet. Versuche es erneut oder zeichne vorerst von Hand.",
    "draftJob.kicker": "Bevor du beginnst",
    "draftJob.title": "Hast du eine Zeichnung oder Skizze?",
    "draftJob.intro":
      "Lade eine Hallenzeichnung oder ein Bild des geplanten Ablaufs hoch, dann erstellt der Assistent einen Vorschlag für dich. Das dauert einige Minuten und läuft im Hintergrund — du kannst währenddessen zeichnen und Maschinen hinzufügen und bekommst hier im Werkzeug Bescheid, sobald der Vorschlag steht.",
    "draftJob.chooseLabel": "Zeichnung oder Bild wählen",
    "draftJob.addMore": "Weitere hinzufügen",
    "draftJob.chooseFiles": "Dateien wählen",
    "draftJob.fileHint": "png, jpg oder pdf, max. {max} Dateien",
    "draftJob.noteLabel": "Was soll die Anlage leisten? (optional)",
    "draftJob.notePlaceholder":
      "Z. B. 18 Pakete pro Stunde, Stapelleistenlegen per Stapler, die Halle ist 48 m lang.",
    "draftJob.scaleHint":
      "Gib gern ein bekanntes Maß an. Ohne Maßstab lässt sich eine Zeichnung nicht messen, und der Assistent sagt das, statt zu raten.",
    "draftJob.send": "Absenden und loszeichnen",
    "draftJob.skip": "Nein danke — ich zeichne selbst",
    "draftJob.tool.get_machine_library": "Maschinenbibliothek gelesen",
    "draftJob.tool.get_current_layout": "Layout geprüft",
    "draftJob.tool.add_machine": "Maschine hinzugefügt",
    "draftJob.tool.remove_machine": "Maschine entfernt",
    "draftJob.tool.set_hall": "Hallenmaße festgelegt",
    "draftJob.tool.clear_line": "Linie geleert",
    "draftJob.tool.draw_hall": "Halle gezeichnet",
    "draftJob.tool.estimate_price": "Preis berechnet",
    "draftJob.tool.propose_variant": "Vorschlag gespeichert",
    "draftJob.building": "Der Assistent erstellt deinen Vorschlag",
    "draftJob.progress": "{step} seit {since}, insgesamt {total}",
    "draftJob.timeHint":
      "Das Modell denkt zwischen den Schritten nach — dort vergeht meist die Zeit. Admins sehen die vollständige Zeitaufteilung unter Assistent.",
    "draftJob.failed": "Der Vorschlag wurde nicht fertig",
    "draftJob.notFinishedSentence": "Der Assistent ist nicht fertig geworden.",
    "draftJob.ready": "Dein Vorschlag ist fertig",
    "draftJob.notFinished": "Der Assistent ist nicht fertig geworden",
    "draftJob.scaleUnverified":
      "Der Maßstab ist nicht belegt. Der Assistent hat kein Maß zum Skalieren der Zeichnung gefunden, die Hallenmaße sind also geschätzt — miss vor Ort nach, bevor du weitermachst.",
    "draftJob.noProposal":
      "Es wurde kein Vorschlag gespeichert. Oben steht die Antwort des Assistenten, unten, was er getan hat.",
    "draftJob.apply": "Vorschlag übernehmen",
    "draftJob.dismiss": "Fertig — entfernen",
    "draftJob.builtBy": "Erstellt von {model}.",
    "draftJob.builtByRounds": "Erstellt von {model} in {rounds} Runden.",
    "draftJob.undoHint":
      "Wenn du einen Vorschlag übernimmst, kannst du ihn mit Strg+Z rückgängig machen.",
    "draftJob.rounds": "{rounds} Arbeitsrunden",
    "draftJob.maxRounds": "Grenze erreicht und nicht fertig geworden",
    "draftJob.noTools":
      "Es wurden keine Werkzeuge aufgerufen. Das Modell hat die Unterlagen vermutlich nie gelesen.",
    "draftJob.toolErrors":
      "Die Fehler oben stammen von den Werkzeugen, nicht vom Modell: Sie zeigen, was es versucht hat und was nicht ging.",
    "draftJob.summary.machines": "{count} Maschinen",
    "draftJob.summary.line": "Linie {length} m",
    "draftJob.summary.hall": "Halle {length} × {width} m",
    "draftJob.summary.walls": "{count} Wände",
    "draftJob.summary.doors": "{count} Tore",
    "history.copyPrompt": "Verlauf kopieren:",
    "history.count": "{count} Ereignisse",
    "history.empty":
      "Im Projekt ist noch nichts passiert. Alles, was du ab jetzt tust, landet in der Liste: hochgeladene Zeichnungen, Fragen an den Assistenten, Änderungen an der Linie.",
    "history.hide": "Ausblenden",
    "history.show": "Anzeigen",
    "history.copied": "Kopiert",
    "history.copy": "Als Text kopieren",
    "history.confirmClear": "Ja, Verlauf leeren",
    "history.clear": "Leeren",
    "history.storageNote":
      "Der Verlauf liegt in diesem Browser und wird beim Speichern des Vorschlags mitgespeichert.",
    "machineImages.productPage": "Produktseite",
    "machineImages.datasheet": "Datenblatt",
    "proposal.logIn": "Melde dich an, um Vorschläge zu speichern.",
    "proposal.fetchFailed": "Deine Vorschläge konnten nicht geladen werden.",
    "proposal.serverStatus": "Der Server antwortete mit {status}.",
    "proposal.saved": "Gespeichert.",
    "proposal.savedTemporary":
      "Nur auf dieser Serverinstanz gespeichert. {reason} Bei einem Neustart geht es verloren.",
    "proposal.offline": "Das Netzwerk hat nicht geantwortet.",
    "proposal.openFailed": "Der Vorschlag konnte nicht geöffnet werden.",
    "proposal.saveAs": "Diesen Vorschlag speichern als",
    "proposal.saving": "Wird gespeichert…",
    "proposal.save": "Speichern",
    "proposal.nameHint":
      "Unterlage {reference}. Speicherst du unter einem bereits vorhandenen Namen, wird ein neuer Vorschlag angelegt — der Name ist eine Bezeichnung, kein Schlüssel.",
    "proposal.empty": "Noch keine gespeicherten Vorschläge.",
    "proposal.open": "Öffnen",
    "share.loaded.title": "Geteilte Konfiguration geöffnet.",
    "share.loaded.body":
      "Unterlage {reference}. Änderungen, die du hier machst, betreffen nicht die Version des Absenders — teile einen neuen Link, wenn du sie zurückschicken willst.",
    "share.loaded.previousDraft":
      "Dein vorheriger Entwurf ist noch da und lässt sich wiederherstellen.",
    "share.unreadable.title": "Der Link konnte nicht gelesen werden.",
    "share.unreadable.body":
      "Er wurde vermutlich unterwegs abgeschnitten — E-Mail-Programme brechen lange Links um. Bitte den Absender, ihn noch einmal zu schicken, am besten als anklickbaren Link statt als Text.",
    "share.outdated.title":
      "Der Link enthält eine Konfiguration, die nicht mehr gültig ist.",
    "share.outdated.body":
      "Sie wurde mit einer älteren Version des Konfigurators erstellt. Bitte den Absender, seine Konfiguration zu öffnen und einen neuen Link zu teilen.",
    "share.restore": "Mein vorheriger Entwurf",
    "model.noModels":
      "Noch keine Maschinenmodelle hinterlegt – Grundflächen werden gezeigt. scripts/step-to-glb.mjs ausführen und die GLB-Datei im Admin angeben.",
    "model.withModels": "{count} von {total} Maschinen haben ein Modell.",
    "model.mismatchRow":
      "{machine}: Das Modell misst {model} m, die Bibliothek nennt {library} m",
    "model.missingTitle": "Die Modelldatei konnte nicht geladen werden",
    "model.missingBody":
      "Die Maschine wird solange als Grundfläche gezeichnet. Meist fehlt dem Server DATABASE_URL – hochgeladene Modelle liegen dann nur im Speicher und verschwinden beim Neustart der Instanz.",
    "model.mismatchTitle": "Modell und Maße weichen ab",
    "model.mismatchBody":
      "Das Modell wird in seiner wirklichen Größe gezeigt – es ist aus der STEP-Datei maßhaltig, also müssen die Maschinendaten korrigiert werden. Laden Sie die Datei im Admin erneut hoch, dann werden die Maße daraus übernommen.",
    "inspector.length": "Länge, m",
    "inspector.lengthLess": "Einen halben Meter kürzer",
    "inspector.lengthMore": "Einen halben Meter länger",
    "inspector.lengthRange":
      "Einstellbar {min}–{max} m. Sie können auch am Griff im Plan ziehen.",
    "cad.lengthHandle": "Ziehen, um die Länge zu ändern",
    "cad.snapHint":
      "Maschinen rasten an Anschlüssen und Kanten der anderen ein. Alt gedrückt halten, um nur dem Raster zu folgen.",
    "area.zones.draw": "Zone zeichnen",
    "area.zones.drawing": "Zeichnen – zum Beenden klicken",
    "area.zones.drawHelp":
      "Ziehen Sie ein Rechteck im Plan. Das Werkzeug bleibt mit derselben Art aktiv, bis Sie Esc drücken. Eine Zone ändern Sie später durch Ziehen an den Ecken.",
    "cad.resizeHandle": "An der Ecke ziehen, um die Größe zu ändern",
    "rule.capacityPending.t":
      "Die Leistung wird verglichen, sobald Sie sie angegeben haben",
    "rule.capacityPending.d":
      "Das Ziel steht noch auf der Vorgabe von {target} Paketen/h. Geben Sie Paket und Leistung in Schritt 2 an, dann werden die Maschinen mit Ihrem eigenen Ziel verglichen.",
    "rule.capacity.fixParam":
      "Lösung: {param} in den Maschineneinstellungen auf {target} stellen.",
    "rule.capacity.fixParallel":
      "Lösung: {count} × {machine} nebeneinander erreichen das Ziel, oder fragen Sie INKAB nach einem schnelleren Modell.",
    "rule.capacity.fixParamButton": "Takt auf {target} Pakete/h stellen",
    "library.title": "Bibliothek",
    "library.all": "Alle Maschinen",
    "library.objects": "Weitere Objekte",
    "library.zones": "Zonen",
    "library.hide": "Bibliothek ausblenden",
    "library.show": "Bibliothek einblenden",
    "library.drawInPlan": "Rechteck im Plan ziehen",
    "library.dragHint":
      "In den Plan ziehen oder klicken, um sie auf freie Fläche zu legen.",
    "area.machines.inBar":
      "Die Maschinenbibliothek ({count} Maschinen) finden Sie im Menü oben. Ziehen Sie Maschinen in den Plan; hier stellen Sie die markierte ein.",
    "category.infeed": "Einlauf",
    "category.stacking": "Paketbildung",
    "category.stickers": "Stapellattenleger",
    "category.transport": "Förderer",
    "category.processing": "Heber und Pressen",
    "category.finishing": "Verpackung",
    "category.outfeed": "Auslauf",
    "category.control": "Steuerung",
    "tour.title": "Geführte Einführung",
    "tour.button": "Anleitung",
    "tour.restart": "Die geführte Einführung erneut starten",
    "tour.progress": "Anleitung, {n} von {total}",
    "tour.skip": "Anleitung überspringen",
    "tour.back": "Zurück",
    "tour.next": "Weiter",
    "tour.finish": "Loslegen",
    "tour.welcome.t": "Willkommen beim INKAB-Layoutkonfigurator",
    "tour.welcome.d":
      "In wenigen Minuten zeigen wir Ihnen, wo alles ist. Sie können die Anleitung überspringen und mit der Schaltfläche Anleitung oben erneut starten.",
    "tour.steps.t": "Vier Schritte",
    "tour.steps.d":
      "Die Halle, Paket und Leistung, die Anlage und die Angebotsunterlage. Klicken Sie auf einen Schritt, um dorthin zu gehen; ein Haken zeigt, dass er erledigt ist.",
    "tour.panel.t": "Einstellungen für den Schritt",
    "tour.panel.d":
      "Der blaue Kasten oben sagt, was Sie in diesem Schritt tun. Wenn Sie eine Maschine oder ein Objekt markieren, erscheinen hier stattdessen deren Einstellungen.",
    "tour.library.t": "Die Bibliothek",
    "tour.library.d":
      "Maschinen, weitere Objekte und Zonen. Ziehen Sie eine Maschine in den Plan oder klicken Sie, um sie auf freie Fläche zu legen. Zugehörige Maschinen wie das Lattenmagazin kommen automatisch mit.",
    "tour.canvas.t": "Der Plan",
    "tour.canvas.d":
      "Ziehen Sie die Maschinen an ihren Platz; sie rasten aneinander ein. Umschalt-Klick markiert mehrere, ein Rechteck über den Boden umschließt, ein Doppelklick markiert die ganze Linie. Strg+Z macht einen ganzen Zug rückgängig.",
    "tour.tools.t": "Werkzeuge",
    "tour.tools.d":
      "Wände, Tore und Zonen zeichnen, Stützen und Stapler aufstellen und Abstände messen. Das Tastenkürzel steht auf jeder Schaltfläche; Esc führt zurück zu Markieren.",
    "tour.objects.t": "Alles im Layout",
    "tour.objects.d":
      "Eine Liste der Maschinen, Wände, Zonen und Objekte. Zum Markieren klicken; ein roter Kreis ist ein Fehler, ein gelbes Dreieck eine Warnung.",
    "tour.status.t": "Maße, Leistung und Beanstandungen",
    "tour.status.d":
      "Maße und Leistung der Anlage. Fehler (rot) müssen behoben, Warnungen (gelb) geprüft werden – klicken Sie, um die Liste und Lösungsvorschläge zu sehen.",
    "tour.done.t": "Bereit zum Start",
    "tour.done.d":
      "Beginnen Sie mit der Halle: Maße, Tore und was bereits dort steht. Die Anleitung starten Sie jederzeit erneut über Anleitung in der oberen Leiste.",
    "legend.zones.question": "Was bedeuten die gestrichelten Flächen?",
    "app.loading": "Wird geladen…",
    "diag.codeHint":
      "Regel {code} – nennen Sie den Code, wenn Sie INKAB kontaktieren.",
    "quote.issueTimes": "{count} Stellen",
    "rule.short.R-103": "Kollision",
    "rule.short.R-104": "Service blockiert",
    "rule.short.R-105": "Schutzzone im Gang",
    "rule.short.R-106": "Zu nah",
    "rule.short.R-107": "Unbekannte Maschine",
    "rule.short.R-201": "Staplergang",
    "rule.short.R-203": "Im Staplergang",
    "rule.short.R-204": "Magazinzugang",
    "rule.short.R-205": "Kein Staplergang",
    "rule.short.R-207": "Gang ohne Tor",
    "rule.short.R-301": "Leistung",
    "rule.short.R-302": "Paketmaß",
    "rule.short.R-303": "Zu schwer",
    "rule.short.R-304": "Holzbreite",
    "rule.short.R-305": "Zu kurz",
    "rule.short.R-401": "Außerhalb der Halle",
    "rule.short.R-402": "Zu hoch",
    "rule.short.R-403": "Wand oder Sperre",
    "rule.short.R-404": "Im Staplergang",
    "rule.short.R-405": "Steht in Objekt",
    "rule.short.R-501": "Maschine fehlt",
    "rule.short.R-602": "Falsch herum",
    "area.product.limitedBy": "Begrenzt durch {name}, {count} Pkt/h.",
    "area.product.meets": "Die Linie erreicht das Ziel.",
    "area.product.today": "Die Linie schafft heute",
    "library.add": "Hinzufügen",
    "library.searchShort": "Suchen",
    "model.loadingFigure": "3D-Modell wird aufgebaut",
    "nav.done": "Erledigt",
    "top.home": "Startseite",
    "start.title": "Planen Sie die Paketlinie in Ihrer eigenen Halle",
    "start.lead":
      "Zeichnen Sie die Halle, beschreiben Sie das Paket und platzieren Sie die Maschinen. Sie erhalten Zeichnung, 3D-Modell und eine Angebotsgrundlage, die wir kalkulieren.",
    "start.new": "Neues Projekt starten",
    "start.fromTemplate": "Mit einem Standardlayout beginnen",
    "start.noAccount":
      "Zum Zeichnen ist kein Konto nötig. Melden Sie sich an, um zu speichern oder zu senden.",
    "start.anim.label":
      "Eine Paketlinie entsteht in einer Halle: Die Maschinen werden nacheinander platziert und die Pakete beginnen zu laufen",
    "start.anim.caption":
      "Stapelleistenleger, einfach: von der leeren Halle zum Fluss",
    "start.anim.replay": "Erneut abspielen",
    "start.steps.title":
      "Vier Schritte von der leeren Halle zur Angebotsgrundlage",
    "start.step1.title": "Die Halle",
    "start.step1.body":
      "Wände, Tore, Stützen und Zonen. Laden Sie einen Grundriss als Vorlage hoch, auch mit schrägen Wänden.",
    "start.step2.title": "Paket und Kapazität",
    "start.step2.body":
      "Maße und Gewicht des Pakets, Holzbreite und wie viele Pakete pro Stunde die Linie schaffen soll.",
    "start.step3.title": "Die Anlage",
    "start.step3.body":
      "Platzieren Sie Maschinen aus der Bibliothek. Das Regelwerk prüft Kollisionen, Staplergassen und Kapazität, während Sie zeichnen.",
    "start.step4.title": "Angebotsgrundlage",
    "start.step4.body":
      "Preis pro Maschine, Zeichnung und 3D-Ansicht. Mit Kollegen teilen oder an INKAB senden.",
    "start.slow.label": "Pakete auf einem Förderband, die durch ein Tor fahren",
    "start.slow.caption":
      "Die Linie läuft nie schneller als ihre langsamste Maschine. Zeigen Sie auf das Band.",
    "start.continue.title": "Dort weitermachen, wo Sie aufgehört haben",
    "start.continue.untitled": "Unbenanntes Projekt",
    "start.continue.meta": "Halle {hall}, {count} Maschinen",
    "start.continue.empty":
      "In diesem Browser wurde noch kein Projekt begonnen.",
    "start.continue.saved":
      "Die Zeichnung wird automatisch im Browser gespeichert. Melden Sie sich an, um sie in Ihrem Konto zu sichern.",
    "start.library.title": "Die Maschinenbibliothek",
    "start.library.lead":
      "{count} Maschinen in {categories} Kategorien, alle mit Maßen, Kapazität und Platzierungsregeln.",
    "start.library.categories": "Kategorien",
    "start.footer": "INKAB, Maschinen für Paket- und Holzhandling",
    "start.footer.call": "Fragen zu einem Layout? Rufen Sie an",
    "cad.hallTitle": "Halle {length} × {width} m, lichte Höhe {height} m",
    "tour.dontShow":
      "Die Anleitung bei neuen Projekten nicht automatisch zeigen",
    "start.demo.label":
      "Die Demoanlage entsteht: Halle, Tore und Zonen werden gezeichnet, die Maschinen nacheinander platziert und die Maße eingetragen",
    "start.demo.hall": "Die Halle wird gezeichnet, {size}",
    "start.demo.zones": "Tore und Zonen: {doors} Tore, {zones} Zonen",
    "start.demo.machine": "Maschine {n} von {total}: {name}",
    "start.demo.dims": "Die Maße werden eingetragen",
    "start.demo.done":
      "Fertig: {machines} Maschinen, {doors} Tore, {zones} Zonen",
    "start.demo.open": "Demo öffnen",
    "newProject.button": "Neues Projekt",
    "newProject.empty": "Leere Halle",
    "newProject.empty.hint":
      "Mit einer leeren Halle in Standardmaßen neu beginnen.",
    "newProject.template": "Aus einem Standardlayout",
    "newProject.template.hint":
      "Eine fertige Linie oder die Demoanlage auf der Startseite wählen.",
    "newProject.safe":
      "Was Sie geöffnet haben, wird gespeichert und kann zurückgeholt werden.",
    "newProject.started": "Neues Projekt gestartet.",
    "newProject.previousSaved":
      "„{name}“ ist gespeichert und kann zurückgeholt werden.",
    "hallShape.title": "Hallenform",
    "hallShape.rect": "Rechteckige Halle",
    "hallShape.rect.short": "Rechteck",
    "hallShape.L": "L-förmige Halle",
    "hallShape.L.short": "L",
    "hallShape.U": "U-förmige Halle",
    "hallShape.U.short": "U",
    "hallShape.T": "T-förmige Halle",
    "hallShape.T.short": "T",
    "hallShape.chamfer": "Halle mit abgeschrägter Ecke",
    "hallShape.chamfer.short": "Schräge",
    "hallShape.a": "Aussparung Länge m",
    "hallShape.b": "Aussparung Breite m",
    "hallShape.turn": "Drehen",
    "hallShape.turnHint":
      "Die Aussparung in die nächste Ecke oder an die nächste Seite verschieben",
    "hallShape.help":
      "Die Aussparung passt sich an, wenn sich die Hallenmaße ändern. Ziehen Sie die graue Fläche im Grundriss zum Feinjustieren.",
    "hallShape.rectHelp":
      "Wählen Sie L, U oder T für eine nicht rechteckige Halle oder Schräge für eine schräge Wand in einer Ecke.",
    "rail.compact": "Nur Symbole",
    "rail.expand": "Namen anzeigen",
    "check.title": "Prüfung vor dem Senden",
    "check.hall": "Halle: {l} × {w} m",
    "check.product": "Pakete: {l} m, {rate} Pak./h",
    "check.machines": "{count} Maschinen in der Linie",
    "check.noMachines": "Keine Maschinen in der Linie",
    "check.errors": "{count} Fehler im Layout",
    "check.noErrors": "Keine Fehler im Layout",
    "check.change": "Ändern",
    "check.add": "Hinzufügen",
    "check.show": "Anzeigen",
    "check.warnings":
      "{count} Warnungen werden mitgeschickt. Sie verhindern das Senden nicht; der Vertrieb sieht sie sich an.",
    "quote.request": "Angebot anfordern",
    "quote.update": "Aktualisierung senden",
    "quote.fixFirst": "Zuerst die Fehler beheben",
    "quote.addFirst": "Zuerst eine Maschine hinzufügen",
    "quote.viewSheet": "Angebotsunterlage anzeigen",
    "quote.sentNote":
      "Gesendet {date}, Referenz {reference}. Wenn Sie etwas ändern, können Sie eine Aktualisierung senden.",
    "submit.needNoErrors": "ein Layout ohne Fehler",
    "submit.attached":
      "Automatisch dabei: der Grundriss, die Maschinenliste mit {machines} Maschinen, die Zonen und Ihre Notizen. Der Vertrieb öffnet dieselbe Zeichnung, die Sie sehen.",
    "submit.updateTitle": "Aktualisierung senden",
    "submit.thanksTitle": "Danke, wir haben Ihre Unterlage erhalten",
    "submit.refLine": "Referenz ",
    "submit.step.received": "Eingegangen",
    "submit.step.review": "Der Vertrieb prüft die Zeichnung",
    "submit.step.reviewHint": "Wir melden uns, falls etwas unklar ist.",
    "submit.step.offer": "Sie erhalten einen Preisvorschlag per E-Mail",
    "submit.step.offerHint":
      "Das Projekt bleibt hier. Ändern Sie es und senden Sie jederzeit eine Aktualisierung.",
    "submit.cancel": "Abbrechen",
  },
};
