mock_provider "aws" {}
mock_provider "aws" {
  alias = "us_east_1"
}
run "new_account" {
  command = plan
  variables {
    account_id          = "123456789012"
    site_bucket_name    = "brixlift-sydney-admin-crm-123456789012"
    aliases             = "admin-crm.example.org"
    acm_certificate_arn = "arn:aws:acm:us-east-1:123456789012:certificate/aaaa0000-0000-0000-0000-000000000000"
  }
  assert {
    condition     = aws_s3_bucket_public_access_block.site.block_public_policy && contains(aws_cloudfront_distribution.site.aliases, "admin-crm.example.org")
    error_message = "The CRM must use the target account and private bucket."
  }
}
