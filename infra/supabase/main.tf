# Instellingen van het (via het dashboard aangemaakte) Supabase-project.
# Het project zelf is handmatig aangemaakt in eu-central-1; Terraform beheert
# auth- en API-configuratie zodat die als code in de repo staat.
#
# Auth: export SUPABASE_ACCESS_TOKEN=... (https://supabase.com/dashboard/account/tokens)
# State bevat API-keys: blijft lokaal en staat in .gitignore.

terraform {
  required_version = ">= 1.6"
  required_providers {
    supabase = {
      source  = "supabase/supabase"
      version = "~> 1.11"
    }
  }
}

provider "supabase" {}

variable "project_ref" {
  description = "Supabase project ref (subdomein van de project-URL)"
  type        = string
}

variable "site_url" {
  description = "Publieke URL van de app (Vercel), gebruikt voor auth-redirects"
  type        = string
  default     = "http://localhost:3000"
}

resource "supabase_settings" "main" {
  project_ref = var.project_ref

  auth = jsonencode({
    site_url            = var.site_url
    uri_allow_list      = "${var.site_url}/**,http://localhost:3000/**"
    disable_signup      = true # alleen door ons aangemaakte testaccounts kunnen inloggen
    password_min_length = 12
  })

  api = jsonencode({
    db_schema            = "public,graphql_public"
    db_extra_search_path = "public,extensions"
    max_rows             = 1000
  })
}

data "supabase_apikeys" "main" {
  project_ref = var.project_ref
}

output "supabase_url" {
  value = "https://${var.project_ref}.supabase.co"
}

output "publishable_key" {
  value     = data.supabase_apikeys.main.publishable_key
  sensitive = true
}

output "secret_key" {
  value     = try(data.supabase_apikeys.main.secret_keys[0].api_key, data.supabase_apikeys.main.service_role_key)
  sensitive = true
}
