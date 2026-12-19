# Serve the pre-built TypeWords static site with python:3.12-alpine
# (dist/ is built locally; python:3.12-alpine is already on the fnOS host)
FROM python:3.12-alpine
WORKDIR /app
COPY dist ./dist
EXPOSE 8000
CMD ["python3", "-m", "http.server", "8000", "--directory", "/app/dist"]
