FROM nginx:alpine

# Copy custom nginx configuration to override default config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy static website assets to the default nginx serving directory
COPY . /usr/share/nginx/html

# Expose port 80 for traffic
EXPOSE 80

# Run nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]
