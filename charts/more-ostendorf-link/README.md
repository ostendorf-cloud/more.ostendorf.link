# more-ostendorf-link

Helm chart for the link page of Simon Ostendorf.

## Prerequisites

- Kubernetes with a working ingress controller or a Gateway API `Gateway`.
- For `httpRoute.enabled`, the Gateway API CRDs and a `Gateway` whose listener allows this
  release's namespace. The chart ships neither.
- For `networkPolicy.enabled`, a CNI that enforces `NetworkPolicy`. Without one the object does
  nothing and raises no error.
- For `metrics.serviceMonitor.enabled`, the `ServiceMonitor` CRD of the Prometheus Operator. The
  chart ships no CRD.

## Install

```sh
helm install more-ostendorf-link oci://ghcr.io/ostendorf-cloud/charts/more-ostendorf-link \
  --version <version> \
  --namespace more-ostendorf-link --create-namespace
```

The command above fails the render: the five required `operator` values have no default, see
[The operator is required](#the-operator-is-required). A default install renders no external
route. Turn on `ingress.enabled` or `httpRoute.enabled`, never both: the render fails when both
are true.

## Values

| Value | Purpose | Default |
| --- | --- | --- |
| `replicaCount` | Number of pods | `1` |
| `image.repository` | Image repository | `ghcr.io/ostendorf-cloud/more.ostendorf.link` |
| `image.tag` | Image tag, empty means the chart's `appVersion` | `""` |
| `image.pullPolicy` | Pull policy | `IfNotPresent` |
| `imagePullSecrets` | Pull secrets | `[]` |
| `serviceAccount.create` | Create a service account, no RBAC is created | `true` |
| `serviceAccount.annotations`, `serviceAccount.name` | Annotations and name | `{}`, `""` |
| `podAnnotations`, `podLabels` | Extra pod metadata | `{}` |
| `podSecurityContext` | Non-root, uid and gid 65532, `RuntimeDefault` seccomp | see `values.yaml` |
| `securityContext` | Read-only root filesystem, no privilege escalation, drop all capabilities | see `values.yaml` |
| `terminationGracePeriodSeconds` | Grace period, at least 23 so the 22 s shutdown of govue fits | `30` |
| `service.port` | Public port, also `ADDR`. Both Services are always `ClusterIP` | `8080` |
| `service.metricsPort` | Metrics port for health, readiness and metrics, also `METRICS_ADDR`, never routed | `9090` |
| `probes.liveness`, `probes.readiness` | Timing of the two probes. The path and the port are fixed | see `values.yaml` |
| `ingress.enabled` | Render an `Ingress` | `false` |
| `ingress.className`, `ingress.annotations`, `ingress.hosts`, `ingress.tls` | Ingress settings | host `more.ostendorf.link` |
| `httpRoute.enabled` | Render an `HTTPRoute` | `false` |
| `httpRoute.hostnames`, `httpRoute.annotations` | Route settings | `[]`, `{}` |
| `httpRoute.parentRefs.name`, `.namespace`, `.sectionName` | The `Gateway`, name and namespace are required when enabled | `""` |
| `config.siteUrl` | `SITE_URL`, empty keeps the application default | `""` |
| `logLevel` | `LOG_LEVEL` | `info` |
| `trustedProxies` | `TRUSTED_PROXIES`, required while `ingress.enabled` or `httpRoute.enabled` is true | `""` |
| `operatorPages` | Always `true`. The library sets `OPERATOR_PAGES` and fails the render without the five required operator values. The application ignores the variable | `true` |
| `config.umami.url`, `config.umami.websiteId` | Server side counting, both or neither | `""` |
| `operator.name` | Required. `OPERATOR_NAME`: the name in the imprint and the privacy page | `""` |
| `operator.street` | Required. `OPERATOR_STREET` | `""` |
| `operator.postalCode` | Required. `OPERATOR_POSTAL_CODE`. Quote it, or use `--set-string`, so a leading zero survives | `""` |
| `operator.city` | Required. `OPERATOR_CITY` | `""` |
| `operator.email` | Required. `OPERATOR_EMAIL`: the contact address of the imprint and the privacy page only | `""` |
| `operator.country` | `OPERATOR_COUNTRY`. Left out of the page when empty | `""` |
| `operator.phone` | `OPERATOR_PHONE`, in international form such as `+49 30 0000000`. Left out when empty, and then the page has no phone and WhatsApp link and the contact card no phone | `""` |
| `operator.representative` | `OPERATOR_REPRESENTATIVE`: who represents the operator. Left out when empty | `""` |
| `operator.register` | `OPERATOR_REGISTER`: the register entry. Left out when empty | `""` |
| `operator.vatId` | `OPERATOR_VAT_ID`. Left out when empty | `""` |
| `operator.contentResponsible` | `OPERATOR_CONTENT_RESPONSIBLE`. Left out when empty | `""` |
| `operator.dataProtection` | `OPERATOR_DATA_PROTECTION`: a data protection contact that differs from `email`. Left out when empty | `""` |
| `networkPolicy.enabled` | Render a `NetworkPolicy` | `false` |
| `networkPolicy.ingressController` | Namespace and pods allowed to reach the public port, the namespace selector is required when enabled | `{}` |
| `networkPolicy.scraper.from` | Peers that may reach the metrics port, a raw NetworkPolicy peer list, an empty list fails the render | every pod of the namespace `monitoring` |
| `metrics.serviceMonitor.enabled` | Render a `ServiceMonitor` for the port `metrics` and the path `/metrics` | `false` |
| `metrics.serviceMonitor.interval` | Scrape interval such as `30s`, empty leaves the field out | `""` |
| `metrics.serviceMonitor.labels` | Extra labels on the `ServiceMonitor`, for example the label the Prometheus selects by | `{}` |
| `networkPolicy.dns.to` | Peers where DNS runs. The policy always allows DNS to them, an empty list fails the render | kube-dns in `kube-system` |
| `networkPolicy.extraIngress`, `networkPolicy.extraEgress` | Extra rules appended to the policy | `[]` |
| `networkPolicy.umami` | Egress to Umami, required when counting is on and the policy is enabled | port `443` |
| `resources` | Requests and limits, no CPU limit | see `values.yaml` |
| `startupProbe` | Optional startup probe against `/healthz` on the metrics port | disabled |
| `nodeSelector`, `tolerations`, `affinity` | Scheduling | empty |

`values.schema.json` rejects a misconfiguration early.

## The operator is required

The imprint, the privacy page, the contact links and the contact card name the operator of the
site. The image holds none of it: the chart passes the `operator` values as the `OPERATOR_*`
environment variables, so one image serves any operator. The values are public page content, not
secrets, and sit in the Deployment manifest. The chart carries no default, because a placeholder
would end up on a public legal page.

- `operator.name`, `street`, `postalCode`, `city` and `email` are required. The render fails
  with a message that lists the missing values when one is empty or holds only blanks. The
  `ostendorf-govue` library raises it through `operatorPages`, and the message never prints a
  value.
- The application refuses to start when a required value is missing or when a value is a
  placeholder such as `TODO` or `[City]`, when `email` is no address, or when a value is longer
  than 300 characters or holds a control character. The pod then ends in a restart loop, and its
  log names the variable and the rule, never the value.
- An empty optional value leaves its variable out of the Deployment and its line out of the page.
- `operator.phone` must be in international form, for example `+49 30 0000000`. The `wa.me`
  WhatsApp link is built from its digits, so a national number opens the wrong chat.
- `values.schema.json` accepts only the twelve keys and strings. A number such as an unquoted
  postal code fails the install, so quote it or use `--set-string`.

```sh
helm install more-ostendorf-link oci://ghcr.io/ostendorf-cloud/charts/more-ostendorf-link \
  --version <version> \
  --namespace more-ostendorf-link --create-namespace \
  --set-string operator.name="Example Operator" \
  --set-string operator.street="Example Street 1" \
  --set-string operator.postalCode=12345 \
  --set-string operator.city="Example City" \
  --set-string operator.email=contact@example.org
```

## Trusted proxies

- `trustedProxies` lists the pods of the ingress controller or the Gateway, comma
  separated. It does not list the whole pod range of the cluster.
- A range wider than the controller pods makes every pod in it a trusted source of
  `X-Forwarded-For`. Name the narrowest range that holds the controller pods.
- The render fails while `ingress.enabled` or `httpRoute.enabled` is true and the value is empty.
- The schema refuses a range with the prefix length 0, such as `0.0.0.0/0` or `::/0`.
- `networkPolicy.enabled` with `networkPolicy.ingressController` limits the public port to the
  controller. The namespace selector is required while the policy is on, an empty pod selector
  admits every pod of that namespace.

The `NetworkPolicy` denies all egress except DNS: the `ostendorf-netpol` library always adds the
DNS rule from `networkPolicy.dns.to`. Only while `config.umami.url` is set does it also allow the
Umami destination, and `networkPolicy.umami` is then required.

## Metrics

- There is no admin port. The metrics port has its own Service, `<fullname>-metrics`. It is always
  `ClusterIP`, not configurable, and carries only the port `metrics` from `service.metricsPort`,
  with the label `app.kubernetes.io/component: metrics`. The application serves `/metrics`,
  `/healthz` and `/readyz` there.
- The main Service carries the port `http` only and no component label.
- Both Services, the container ports, the probes, the pod and container security contexts and the
  shared environment variables come from the `ostendorf-govue` library chart.
- `metrics.serviceMonitor.enabled` renders a `ServiceMonitor` that selects the metrics Service by
  its labels and scrapes the port `metrics`, path `/metrics`. It is off by default.
- `metrics.serviceMonitor.labels` adds labels on top of the chart's labels. A key that both set
  takes the value from `labels`.
- The `NetworkPolicy` admits the metrics port from `networkPolicy.scraper.from` only. The chart
  takes the rule from the `ostendorf-netpol` library chart, which it depends on for that helper
  alone.
- The default peer is every pod of the namespace `monitoring`. That namespace is not verified
  against a running collector. Check it and override the list where it differs.
- An empty `networkPolicy.scraper.from` fails the render.

## Upgrade notes

- The chart adopts the `ostendorf-govue` 0.1.0 library chart. The changes in values:
  - `LISTEN_ADDR` is renamed to `ADDR` in the application, with no alias. The chart sets it from
    `service.port`, so only a hand written environment needs the new name.
  - `config.trustedProxyCidrs` moves to `trustedProxies`, and `config.logLevel` to `logLevel`.
  - `nameOverride`, `fullnameOverride`, `service.type`, `livenessProbe` and `readinessProbe` are
    gone. The names are `<release>-<chart>`, both Services are `ClusterIP`, and the probe timing
    moves to `probes.liveness` and `probes.readiness`.
  - The label `app.kubernetes.io/part-of` and the label `app.kubernetes.io/component: server` of
    the main Service are gone. The Deployment selector keeps its two labels, so an upgrade needs
    no recreate of the Deployment.
  - The library names every object `<release>-<chart>`, even when the release name holds the
    chart name. Check `helm template` against the old names before an upgrade, since a changed
    name replaces the object.
  - The pod always carries a `terminationGracePeriodSeconds` of 30.
  - `networkPolicy.dns` takes `to`, a peer list, instead of two selectors. The policy now always
    allows DNS, also while counting is off.
  - `ostendorf-netpol` stays at 0.4.0.

- The admin port is gone, the chart has a metrics port instead. `service.adminPort` (default
  `8081`) is renamed to `service.metricsPort` with the new default `9090`. Rename the key in your
  values. The main Service no longer carries the second port. The container port, the probes and
  the `ServiceMonitor` use the name `metrics`, and the scraper rule of the `NetworkPolicy` admits
  the port from `service.metricsPort`. A new Service `<fullname>-metrics` of type `ClusterIP`
  carries it, so point any scrape configuration that used the main Service at the new one.
  `ostendorf-netpol` moves from 0.2.0 to 0.4.0, which admits the metrics port, default 9090.

- The `operator` values are new and required. An upgrade without `operator.name`, `street`,
  `postalCode`, `city` and `email` fails the render, so set them before you upgrade.

- `networkPolicy.metrics` is removed. It took a `namespaceSelector` and a `podSelector` as label
  maps and rendered no rule while both were empty. The render now fails while either one is set,
  so no old override is dropped silently. Move the labels to `networkPolicy.scraper.from`, a raw
  list of peers:

  ```yaml
  networkPolicy:
    scraper:
      from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: monitoring
          podSelector:
            matchLabels:
              app.kubernetes.io/name: alloy
  ```

- The scraper rule now renders whenever `networkPolicy.enabled` is true, from the default peer
  unless overridden. Before, no rule existed while `networkPolicy.metrics` was empty. The list
  cannot be empty to switch the rule off, because the render fails.
- Neither Umami value is a secret, so the chart has no `Secret`.
- The chart takes its default image tag from `appVersion`, which release-me stamps on every
  release together with `version`.

## Uninstall

```sh
helm uninstall more-ostendorf-link --namespace more-ostendorf-link
```

- Everything the chart rendered is removed. The application keeps no state.
- The chart never creates the namespace, a `Gateway` or a CRD. Those stay behind.
- Delete a namespace created with `--create-namespace` yourself.
