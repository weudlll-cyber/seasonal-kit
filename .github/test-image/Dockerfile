# @file   .github/test-image/Dockerfile
# @brief  The kit's small test image: one static page on port 8080, for the proof runs of the
#         reusable scan and image workflows. Never published as part of the kit.
# Source: new in the kit; the base is the nginx the ops tests pin (.github/workflows/ci.yml).
FROM mirror.gcr.io/library/nginx:1.31.10-alpine@sha256:7fc0fb4af7bf006aeb31aea88069976060f8f0a0a86b667126742cc17f4e31ae
# Alpine's fixed packages over the pinned base's (the scan of 2026-12-23 named 19 HIGH findings in busybox,
# openssl and libxml2, each with a fixed version in the repository): the base stays pinned by digest and only
# the patch level of its own packages moves, so the scan stays clean between two base bumps.
RUN apk upgrade --no-cache
COPY default.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
