<script setup lang="ts">
import { OPERATOR, STORAGE } from './operator'
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">
      This is a translation. The German version of this page is the legally binding one.
    </p>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">In short</h2>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>This page sets a cookie only when you switch the language with the header link.</li>
        <li>It loads no scripts, fonts or images from third party servers.</li>
        <li>There is no form and no login.</li>
        <li>
          Page views are counted on the server, without a script in your browser (section 2.5).
        </li>
        <li>The page runs on my own hardware in Germany.</li>
      </ul>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">1. Controller</h2>
      <p>
        {{ OPERATOR.name }}<br />
        {{ OPERATOR.street }}<br />
        {{ OPERATOR.postalCode }} {{ OPERATOR.city }}, {{ OPERATOR.country }}<br />
        Email:
        <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
          OPERATOR.email
        }}</a>
      </p>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">2. What this page processes</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.1 The application's access log</h3>
        <p>
          The application serves ready made pages and the contact file. For each request it writes
          one line to its access log. The line contains:
        </p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>the time of the request</li>
          <li>the request method</li>
          <li>the page as a route pattern, never the path with its parameters</li>
          <li>the HTTP status code, the amount of data transferred and the duration</li>
          <li>
            your IP address in full. Behind the ingress in front of the application it is the
            address the ingress reports as yours.
          </li>
          <li>a random request identifier</li>
        </ul>
        <p>
          The user agent and the referrer are not logged there. The access log is deleted after 30
          days.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.2 The ingress log</h3>
        <p>
          The cluster's ingress in front of the application keeps a log of its own. It contains your
          IP address, the date and time, the request line with path and parameters, the HTTP status
          code, the amount of data transferred, the referrer if your browser sends it, and the user
          agent. This log is deleted after 30 days as well.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.3 Cookie and browser storage</h3>
        <p>
          If you switch the language with the header link, your browser stores your choice in a
          cookie named <code>{{ STORAGE.languageCookie }}</code>. It holds only the language code,
          lasts one year and sends you to the chosen language on your next visit. Without a language
          switch it is not set.
        </p>
        <p>
          If you change the appearance with the header button (light, dark or system setting), your
          browser keeps the choice locally under the key <code>{{ STORAGE.themeKey }}</code> in
          local storage. The entry does not leave your device.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.4 Content and links to other providers</h3>
        <p>
          The page embeds no scripts, fonts, images, maps or videos from third party servers. It
          links to Instagram, Facebook, WhatsApp, GitHub, LinkedIn and my own websites. These are
          plain links. Data goes to the provider only when you follow a link. Then the provider's
          own privacy statement applies.
        </p>
        <p>
          The button to save the contact downloads a file with name, phone number, email address and
          website from this server. Only the entry in the access log arises.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.5 Counting page views</h3>
        <p>
          The page counts views on the server with Umami. No script runs in your browser, no cookie
          is set and nothing is read from your device. A view is counted after an HTML page was
          served successfully. The contact file is not counted.
        </p>
        <p>The following is sent to Umami:</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>the page as a route pattern, never the address with parameters</li>
          <li>the origin of a referring website (scheme, host, port), never its path</li>
          <li>the first language tag of your browser</li>
          <li>the user agent of your browser</li>
          <li>
            your IP address, shortened before sending to its first three bytes (IPv4, /24) or its
            first six bytes (IPv6, /48)
          </li>
          <li>the host name of this page and the identifier of the website at Umami</li>
        </ul>
        <p>
          Umami derives country, region and city from the shortened IP address. From the shortened
          address, the user agent, a secret key and the current month, Umami forms a pseudonymous
          identifier that groups the views of one visit. It changes every month. Umami does not
          receive the full IP address. No merging with other data and no identification of
          individual visitors takes place.
        </p>
        <p>
          A visitor who sends Do Not Track (<code>DNT: 1</code>) or Global Privacy Control (<code
            >Sec-GPC: 1</code
          >) is not counted. Prefetches, bots, requests from private addresses, redirects, error
          pages and files such as scripts and images are not counted either.
        </p>
        <p>
          I operate Umami myself on my own hardware in Germany. The statistics data is deleted after
          14 months.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.6 Contact by email or phone</h3>
        <p>
          If you write to me or call me, I process your details and the content of your message to
          answer your request.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.7 Operation and legal basis</h3>
        <p>
          The page runs on my own hardware in Germany. There is no hosting provider and no processor
          for hosting.
        </p>
        <p>
          For both logs and for counting page views the legal basis is Art. 6(1)(f) GDPR. My
          legitimate interest is the secure operation of the page, the analysis of errors, the
          defence against abuse and an understanding of how the page is used. I weighed this
          interest against your rights and keep the data minimal.
        </p>
        <p>
          The language cookie and the appearance entry are needed to apply a setting you chose. The
          cookie is set only after you switch the language.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">2.8 Objection</h3>
        <p>
          You can object to the counting and to the logs at any time (Art. 21 GDPR) by writing to me
          at
          <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
            OPERATOR.email
          }}</a>. You object to the counting automatically when your browser sends Do Not Track or
          Global Privacy Control. The page honours these signals.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">3. Your rights</h2>
      <p>Under the General Data Protection Regulation you have:</p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>the right of access to your data (Art. 15 GDPR)</li>
        <li>the right to rectification of inaccurate data (Art. 16 GDPR)</li>
        <li>the right to erasure (Art. 17 GDPR)</li>
        <li>the right to restriction of processing (Art. 18 GDPR)</li>
        <li>the right to data portability (Art. 20 GDPR)</li>
        <li>the right to object to processing (Art. 21 GDPR)</li>
      </ul>
      <p>
        Please contact
        <a class="text-accent-text hover:underline" :href="`mailto:${OPERATOR.email}`">{{
          OPERATOR.email
        }}</a>.
      </p>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">4. Complaint to a supervisory authority</h2>
      <p>
        You have the right to lodge a complaint with a data protection supervisory authority (Art.
        77 GDPR), in particular in the member state of your habitual residence, place of work or
        place of the alleged infringement.
      </p>
    </section>
  </div>
</template>
