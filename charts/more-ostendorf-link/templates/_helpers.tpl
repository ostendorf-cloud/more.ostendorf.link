{{/*
Expand the name of the chart.
*/}}
{{- define "more-ostendorf-link.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to
this (by the DNS naming spec).
*/}}
{{- define "more-ostendorf-link.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "more-ostendorf-link.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
Common labels without a component. The metrics Service adds its own component.
*/}}
{{- define "more-ostendorf-link.baseLabels" -}}
helm.sh/chart: {{ include "more-ostendorf-link.chart" . }}
{{ include "more-ostendorf-link.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/part-of: {{ include "more-ostendorf-link.name" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{/*
Common labels, with the component server.
*/}}
{{- define "more-ostendorf-link.labels" -}}
{{ include "more-ostendorf-link.baseLabels" . }}
app.kubernetes.io/component: server
{{- end -}}

{{/*
Selector labels. Deliberately excludes app.kubernetes.io/version: a selector
must stay stable across an image upgrade, matchLabels is immutable once a
Deployment exists.
*/}}
{{- define "more-ostendorf-link.selectorLabels" -}}
app.kubernetes.io/name: {{ include "more-ostendorf-link.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/*
Create the name of the service account to use.
*/}}
{{- define "more-ostendorf-link.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{- default (include "more-ostendorf-link.fullname" .) .Values.serviceAccount.name -}}
{{- else -}}
{{- default "default" .Values.serviceAccount.name -}}
{{- end -}}
{{- end -}}

{{/*
A NetworkPolicy peer from a cidr and two label maps. A cidr renders an ipBlock,
the selectors render a namespaceSelector and a podSelector. Called with a dict
holding cidr, namespaceSelector and podSelector, any of them may be empty.
*/}}
{{- define "more-ostendorf-link.networkPolicy.peer" -}}
{{- $peer := dict -}}
{{- with .cidr -}}
{{- $_ := set $peer "ipBlock" (dict "cidr" .) -}}
{{- end -}}
{{- with .namespaceSelector -}}
{{- $_ := set $peer "namespaceSelector" (dict "matchLabels" .) -}}
{{- end -}}
{{- with .podSelector -}}
{{- $_ := set $peer "podSelector" (dict "matchLabels" .) -}}
{{- end -}}
{{- toYaml $peer -}}
{{- end -}}
