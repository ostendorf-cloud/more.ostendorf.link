<script setup lang="ts">
import { OPERATOR, STORAGE } from './operator'
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">Kurz vorab</h2>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>
          Diese Seite setzt ein Cookie nur dann, wenn Sie die Sprache über den Link in der Kopfzeile
          wechseln.
        </li>
        <li>Sie lädt keine Skripte, Schriften oder Bilder von fremden Servern nach.</li>
        <li>Es gibt kein Formular und keine Anmeldung.</li>
        <li>
          Seitenaufrufe werden auf dem Server gezählt, ohne ein Skript in Ihrem Browser (Abschnitt
          2.5).
        </li>
        <li>Die Seite läuft auf eigener Hardware in Deutschland.</li>
      </ul>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">1. Verantwortlicher</h2>
      <p>
        {{ OPERATOR.name }}<br />
        {{ OPERATOR.street }}<br />
        {{ OPERATOR.postalCode }} {{ OPERATOR.city }}<br />
        E-Mail:
        <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
          OPERATOR.email
        }}</a>
      </p>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">2. Was diese Seite verarbeitet</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.1 Zugriffsprotokoll der Anwendung</h3>
        <p>
          Die Anwendung liefert fertige Seiten und die Kontaktdatei aus. Dabei schreibt sie je
          Anfrage eine Zeile in ihr Zugriffsprotokoll. Die Zeile enthält:
        </p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>den Zeitpunkt der Anfrage</li>
          <li>die Anfragemethode</li>
          <li>die aufgerufene Seite als Routenmuster, nie den Pfad mit seinen Parametern</li>
          <li>den HTTP-Statuscode, die Menge der übertragenen Daten und die Dauer</li>
          <li>
            Ihre IP-Adresse in voller Länge. Hinter dem vorgeschalteten Ingress ist das die Adresse,
            die dieser als Ihre meldet.
          </li>
          <li>eine zufällige Anfragekennung</li>
        </ul>
        <p>
          Der User-Agent und der Referrer werden dort nicht protokolliert. Das Zugriffsprotokoll
          wird nach 30 Tagen gelöscht.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.2 Protokoll des Ingress</h3>
        <p>
          Der Ingress des Clusters vor der Anwendung führt ein eigenes Protokoll. Es enthält Ihre
          IP-Adresse, Datum und Uhrzeit, die Anfragezeile mit Pfad und Parametern, den
          HTTP-Statuscode, die Menge der übertragenen Daten, den Referrer, sofern Ihr Browser ihn
          sendet, und den User-Agent. Auch dieses Protokoll wird nach 30 Tagen gelöscht.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.3 Cookie und Speicher im Browser</h3>
        <p>
          Wenn Sie die Sprache über den Link in der Kopfzeile wechseln, speichert Ihr Browser Ihre
          Wahl in einem Cookie mit dem Namen <code>{{ STORAGE.languageCookie }}</code>. Es enthält
          nur den Sprachcode, gilt ein Jahr und dient dazu, Sie beim nächsten Besuch auf die
          gewählte Sprache zu leiten. Ohne Ihren Sprachwechsel wird es nicht gesetzt.
        </p>
        <p>
          Wenn Sie das Erscheinungsbild über die Schaltfläche in der Kopfzeile ändern (hell, dunkel
          oder Systemeinstellung), merkt sich Ihr Browser die Wahl lokal unter dem Schlüssel
          <code>{{ STORAGE.themeKey }}</code> im lokalen Speicher. Der Eintrag verlässt Ihr Gerät
          nicht.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.4 Inhalte und Links zu anderen Anbietern</h3>
        <p>
          Die Seite bindet keine Skripte, Schriften, Bilder, Karten oder Videos von fremden Servern
          ein. Sie verlinkt auf Instagram, Facebook, WhatsApp, GitHub, LinkedIn und eigene Websites.
          Diese Links sind einfache Verweise. Daten gehen erst an den jeweiligen Anbieter, wenn Sie
          einem Link folgen. Dann gilt dessen Datenschutzerklärung.
        </p>
        <p>
          Die Schaltfläche zum Speichern des Kontakts lädt eine Datei mit Name, Telefonnummer,
          E-Mail-Adresse und Website vom eigenen Server. Dabei entsteht nur der Eintrag im
          Zugriffsprotokoll.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.5 Zählung der Seitenaufrufe</h3>
        <p>
          Die Seite zählt Aufrufe auf dem Server mit Umami. In Ihrem Browser läuft kein Skript, es
          wird kein Cookie gesetzt und nichts auf Ihrem Gerät gelesen. Gezählt wird, nachdem eine
          HTML-Seite erfolgreich ausgeliefert wurde. Die Kontaktdatei wird nicht gezählt.
        </p>
        <p>An Umami werden gesendet:</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>die Seite als Routenmuster, nie die Adresse mit Parametern</li>
          <li>der Ursprung einer verweisenden Website (Schema, Host, Port), nie deren Pfad</li>
          <li>das erste Sprachkürzel Ihres Browsers</li>
          <li>der User-Agent Ihres Browsers</li>
          <li>
            Ihre IP-Adresse, vor dem Senden gekürzt auf die ersten drei Bytes (IPv4, /24) oder die
            ersten sechs Bytes (IPv6, /48)
          </li>
          <li>der Hostname dieser Seite und die Kennung der Website bei Umami</li>
        </ul>
        <p>
          Umami leitet aus der gekürzten IP-Adresse Land, Region und Stadt ab. Aus der gekürzten
          Adresse, dem User-Agent, einem geheimen Schlüssel und dem aktuellen Monat bildet Umami
          eine pseudonyme Kennung, die die Aufrufe eines Besuchs zusammenfasst. Sie wechselt jeden
          Monat. Die volle IP-Adresse erhält Umami nicht. Eine Zusammenführung mit anderen Daten
          oder eine Identifizierung einzelner Besucher findet nicht statt.
        </p>
        <p>
          Wer das Signal Do Not Track (<code>DNT: 1</code>) oder Global Privacy Control (<code
            >Sec-GPC: 1</code
          >) sendet, wird nicht gezählt. Auch Prefetches, Bots, Anfragen aus privaten
          Adressbereichen, Weiterleitungen, Fehlerseiten und Dateien wie Skripte und Bilder werden
          nicht gezählt.
        </p>
        <p>
          Ich betreibe Umami selbst auf eigener Hardware in Deutschland. Die Statistikdaten werden
          nach 14 Monaten gelöscht.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.6 Kontakt per E-Mail oder Telefon</h3>
        <p>
          Wenn Sie mir schreiben oder mich anrufen, verarbeite ich Ihre Angaben und den Inhalt Ihrer
          Nachricht, um Ihre Anfrage zu beantworten.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.7 Betrieb und Rechtsgrundlage</h3>
        <p>
          Die Seite läuft auf eigener Hardware in Deutschland. Es gibt keinen Hosting-Anbieter und
          keinen Auftragsverarbeiter für das Hosting.
        </p>
        <p>
          Für die beiden Protokolle und für die Zählung der Seitenaufrufe ist die Rechtsgrundlage
          Art. 6 Abs. 1 lit. f DSGVO. Mein berechtigtes Interesse ist der sichere Betrieb der Seite,
          die Analyse von Fehlern, die Abwehr von Missbrauch und das Verständnis davon, wie die
          Seite genutzt wird. Ich habe dieses Interesse gegen Ihre Rechte abgewogen und halte die
          Daten gering.
        </p>
        <p>
          Das Sprach-Cookie und der Eintrag zum Erscheinungsbild sind nötig, um Ihre ausdrückliche
          Einstellung umzusetzen. Das Cookie wird erst nach Ihrem Sprachwechsel gesetzt.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.8 Widerspruch</h3>
        <p>
          Sie können der Zählung und den Protokollen jederzeit widersprechen (Art. 21 DSGVO), indem
          Sie mir an
          <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
            OPERATOR.email
          }}</a>
          schreiben. Der Zählung widersprechen Sie automatisch, wenn Ihr Browser Do Not Track oder
          Global Privacy Control sendet. Die Seite beachtet diese Signale.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">3. Ihre Rechte</h2>
      <p>Nach der Datenschutz-Grundverordnung haben Sie das Recht auf:</p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>Auskunft über Ihre Daten (Art. 15 DSGVO)</li>
        <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
        <li>Löschung (Art. 17 DSGVO)</li>
        <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
        <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
        <li>Widerspruch gegen die Verarbeitung (Art. 21 DSGVO)</li>
      </ul>
      <p>
        Wenden Sie sich dazu an
        <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
          OPERATOR.email
        }}</a>.
      </p>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">4. Beschwerde bei einer Aufsichtsbehörde</h2>
      <p>
        Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77
        DSGVO), insbesondere in dem Mitgliedstaat Ihres gewöhnlichen Aufenthaltsorts, Ihres
        Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes.
      </p>
    </section>
  </div>
</template>
