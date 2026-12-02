FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js admin.js settings.js grades.js school.js feedback.js staff.js reports.js lessons.js exams.js skills.js alerts.js plan.js plan1448-template.js protect.js ./
COPY public ./public
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
