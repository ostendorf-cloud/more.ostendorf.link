{{/*
The names and labels come from the ostendorf-govue library. Only what the library has no helper
for stays here.
*/}}

{{/*
Create the name of the service account to use.
*/}}
{{- define "more-ostendorf-link.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{- default (include "ostendorf-govue.fullname" .) .Values.serviceAccount.name -}}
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
