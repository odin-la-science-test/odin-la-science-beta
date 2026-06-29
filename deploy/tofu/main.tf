# OpenTofu provisioning entry — per AgDR-0101 (OpenTofu as IaC provisioning tool).
# Provisions the OVH VPS; tfstate on an S3-compatible OVH Object Storage backend.

terraform {
  required_version = ">= 1.8.0"

  required_providers {
    ovh = {
      source  = "ovh/ovh"
      version = "~> 0.50"
    }
  }

  backend "s3" {
    bucket                      = ""
    key                         = "ols/terraform.tfstate"
    region                      = "GRA"
    endpoints                   = { s3 = "https://s3.GRA.io.cloud.ovh.net" }
    skip_credentials_validation = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_metadata_api_check     = true
    use_path_style              = true
  }
}

provider "ovh" {
  endpoint = "ovh-eu"
}

module "vps_prod" {
  source       = "./modules/ovh-vps"
  name         = "ols-prod"
  region       = var.region
  vps_plan     = var.vps_plan_prod
  ssh_key_ids  = var.ssh_key_ids
  monitoring   = true
}
