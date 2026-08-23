#!/bin/sh
set -eu

umask 077
cat > /tmp/s3.json <<EOF
{
  "identities": [
    {
      "name": "pastehub",
      "credentials": [{"accessKey": "${S3_ACCESS_KEY}", "secretKey": "${S3_SECRET_KEY}"}],
      "actions": ["Read", "Write", "List", "Tagging", "Admin"]
    }
  ]
}
EOF

exec weed server \
  -dir=/data \
  -ip=seaweedfs \
  -ip.bind=0.0.0.0 \
  -s3 \
  -s3.port=8333 \
  -s3.config=/tmp/s3.json \
  -s3.allowedOrigins="${S3_ALLOWED_ORIGIN}"
