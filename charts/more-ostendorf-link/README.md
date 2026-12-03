# more-ostendorf-link

Helm chart for the link page of Simon Ostendorf.

## Prerequisites

- Kubernetes with a working ingress controller or a Gateway API `Gateway`.
- For `httpRoute.enabled`, the Gateway API CRDs and a `Gateway` whose listener allows this
  release's namespace. The chart ships neither.
- For `networkPolicy.enabled`, a CNI that enforces `NetworkPolicy`. Without one the object does
  nothing and raises no error.

## Install

```sh
helm install more-ostendorf-link oci://ghcr.io/ostendorf-cloud/charts/more-ostendorf-link \
  --version <version> \
  --namespace more-ostendorf-link --create-namespace
```

A default install renders no external route. Turn on `ingress.enabled` or `httpRoute.enabled`,
never both: the render fails when both are true.

## Values

| Value | Purpose | Default |
| --- | --- | --- |
| `replicaCount` | Number of pods | `1` |
| `image.repository` | Image repository | `ghcr.io/ostendorf-cloud/more.ostendorf.link` |
| `image.tag` | Image tag, empty means the chart's `appVersion` | `""` |
| `image.pullPolicy` | Pull policy | `IfNotPresent` |
| `imagePullSecrets` | Pull secrets | `[]` |
| `nameOverride`, `fullnameOverride` | Name overrides | `""` |
| `serviceAccount.create` | Create a service account, no RBAC is created | `true` |
| `serviceAccount.annotations`, `serviceAccount.name` | Annotations and name | `{}`, `""` |
| `podAnnotations`, `podLabels` | Extra pod metadata | `{}` |
| `podSecurityContext` | Non-root, uid and gid 65532, `RuntimeDefault` seccomp | see `values.yaml` |
| `securityContext` | Read-only root filesystem, no privilege escalation, drop all capabilities | see `values.yaml` |
| `service.type` | Service type | `ClusterIP` |
| `service.port` | Public port, also `LISTEN_ADDR` | `8080` |
| `service.adminPort` | Admin port for health, readiness and metrics, also `ADMIN_ADDR`, never routed | `8081` |
| `ingress.enabled` | Render an `Ingress` | `false` |
| `ingress.className`, `ingress.annotations`, `ingress.hosts`, `ingress.tls` | Ingress settings | host `more.ostendorf.link` |
| `httpRoute.enabled` | Render an `HTTPRoute` | `false` |
| `httpRoute.hostnames`, `httpRoute.annotations` | Route settings | `[]`, `{}` |
| `httpRoute.parentRefs.name`, `.namespace`, `.sectionName` | The `Gateway`, name and namespace are required when enabled | `""` |
| `config.siteUrl` | `SITE_URL`, empty keeps the application default | `""` |
| `config.logLevel` | `LOG_LEVEL` | `info` |
| `config.trustedProxyCidrs` | `TRUSTED_PROXIES`, required while `ingress.enabled` or `httpRoute.enabled` is true | `""` |
| `config.umami.url`, `config.umami.websiteId` | Server side counting, both or neither | `""` |
| `networkPolicy.enabled` | Render a `NetworkPolicy` | `false` |
| `networkPolicy.ingressController` | Namespace and pods allowed to reach the public port, the namespace selector is required when enabled | `{}` |
| `networkPolicy.metrics` | Who may reach the admin port, empty renders no rule | `{}` |
| `networkPolicy.dns` | DNS egress destination, used only while counting is on | kube-dns in `kube-system` |
| `networkPolicy.umami` | Egress to Umami, required when counting is on and the policy is enabled | port `443` |
| `resources` | Requests and limits, no CPU limit | see `values.yaml` |
| `startupProbe`, `livenessProbe`, `readinessProbe` | Probes against the admin port | see `values.yaml` |
| `nodeSelector`, `tolerations`, `affinity` | Scheduling | empty |

`values.schema.json` rejects a misconfiguration early.

## Trusted proxies

- `config.trustedProxyCidrs` lists the pods of the ingress controller or the Gateway, comma
  separated. It does not list the whole pod range of the cluster.
- A range wider than the controller pods makes every pod in it a trusted source of
  `X-Forwarded-For`. Name the narrowest range that holds the controller pods.
- The render fails while `ingress.enabled` or `httpRoute.enabled` is true and the value is empty.
- The schema refuses a range with the prefix length 0, such as `0.0.0.0/0` or `::/0`.
- `networkPolicy.enabled` with `networkPolicy.ingressController` limits the public port to the
  controller. The namespace selector is required while the policy is on, an empty pod selector
  admits every pod of that namespace.

The `NetworkPolicy` denies all egress by default: the page reaches nothing. Only while
`config.umami.url` is set does it allow DNS and the Umami destination, and `networkPolicy.umami`
is then required.

## Upgrade notes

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
