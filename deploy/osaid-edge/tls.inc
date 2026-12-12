ssl_certificate /etc/letsencrypt/live/osaid.io/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/osaid.io/privkey.pem;
ssl_protocols TLSv1.2 TLSv1.3;
access_log off;
error_log /var/log/nginx/error.log crit;
