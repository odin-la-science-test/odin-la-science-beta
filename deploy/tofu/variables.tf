variable "region" {
  type        = string
  description = "OVH region — EU/EEA datacenters only (GRA, SBG, RBX, DE, WAW)"
  default     = "GRA"

  # Region-allowlist validation, defaulting to OVH's EU/EEA datacenters so
  # `tofu plan`/`apply` fails closed on any non-EU region (e.g. BHS = Beauharnois,
  # Canada — removed from the example above). Data-residency-by-default is the
  # paved-road secure default for EU-oriented consumers; a consumer in another
  # jurisdiction widens this allowlist deliberately (a visible change, not a silent
  # misconfig). GRA=Gravelines, SBG=Strasbourg, RBX=Roubaix (FR), DE=Frankfurt,
  # WAW=Warsaw — all EEA.
  validation {
    condition     = contains(["GRA", "SBG", "RBX", "DE", "WAW"], var.region)
    error_message = "region must be an OVH EU/EEA datacenter (GRA, SBG, RBX, DE, WAW): a non-EU region breaks data-residency-by-default — widen the allowlist deliberately if your jurisdiction differs."
  }
}

variable "vps_plan_prod" {
  type        = string
  description = "OVH VPS plan reference for production"
}

variable "ssh_key_ids" {
  type        = list(string)
  description = "OVH SSH key IDs authorised on VPS instances"
}
