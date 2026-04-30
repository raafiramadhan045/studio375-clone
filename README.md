# Studio 375 Clone - Full-Stack Creative Agency Website

A fully functional clone of the Studio 375 website with a Node.js/Express backend, SQLite database, and a beautiful dark-themed frontend featuring the iconic text scramble effect.

## Features

### Frontend
- **Text Scramble Effect** - Animated character decode on hero section keywords
- **Custom Cursor** - Smooth animated cursor with hover states
- **Scroll Reveal** - Elements animate in as you scroll
- **Loading Screen** - Animated loading sequence
- **Parallax Background** - Subtle depth effect
- **Responsive Design** - Mobile-first, works on all devices
- **Smooth Scroll Navigation** - Anchor links with smooth scrolling
- **Dark Theme** - Elegant dark aesthetic with gold accent

### Backend
- **REST API** - Full CRUD operations for all content
- **SQLite Database** - Lightweight, file-based database
- **JWT Authentication** - Secure admin panel access
- **Contact Form** - Store and manage messages
- **Image Uploads** - Multer for project image handling
- **Rate Limiting** - API protection
- **Security Headers** - Helmet.js protection
- **Input Validation** - Express-validator

### Admin Panel
- **Dashboard** - Overview stats and quick actions
- **Content Editor** - Edit hero, about, contact sections
- **Services Manager** - Add/edit/delete services
- **Projects Manager** - Upload images, manage portfolio
- **Awards Manager** - Track recognitions
- **Messages Inbox** - View contact form submissions
- **Site Settings** - Global configuration

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# 1. Extract the project
cd studio375-clone

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# 4. Open in browser
# Frontend: http://localhost:3000
# Admin:    http://localhost:3000/admin
```

### Default Admin Password
The default password is hashed in the `.env` file. To change it:

```bash
# Generate a new hash
node -e "const bcrypt=require('bcryptjs');console.log(bcrypt.hashSync('your-new-password',10))"

# Update .env file with the new hash
```

## Project Structure

```
studio375-clone/
├── server.js              # Main Express server
├── package.json           # Dependencies
├── .env                   # Environment variables
├── .env.example           # Example env file
├── data/
│   └── studio.db          # SQLite database (auto-created)
├── uploads/               # Uploaded images
├── views/
│   ├── index.ejs          # Main website
│   └── admin.ejs          # Admin panel
├── public/
│   ├── css/
│   │   └── main.css       # Stylesheet
│   └── js/
│       └── main.js        # Frontend scripts
└── README.md
```

## API Endpoints

### Public
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/site-data` | Get all site content |
| GET | `/api/services` | List services |
| GET | `/api/projects` | List projects |
| GET | `/api/awards` | List awards |
| GET | `/api/contact` | Get contact info |
| POST | `/api/contact/send` | Submit contact form |

### Admin (Requires JWT)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Admin login |
| PUT | `/api/hero` | Update hero |
| PUT | `/api/about` | Update about |
| POST | `/api/services` | Create service |
| PUT | `/api/services/:id` | Update service |
| DELETE | `/api/services/:id` | Delete service |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/awards` | Create award |
| PUT | `/api/awards/:id` | Update award |
| DELETE | `/api/awards/:id` | Delete award |
| PUT | `/api/contact` | Update contact |
| GET | `/api/messages` | List messages |
| PUT | `/api/messages/:id/read` | Mark read |
| DELETE | `/api/messages/:id` | Delete message |
| PUT | `/api/settings` | Update setting |

## Customization Guide

### 1. Change Studio Name & Branding
1. Go to `/admin` and login
2. Navigate to **Settings** tab
3. Update Site Title and Studio Name
4. Go to **Hero** tab and update headline
5. Go to **About** tab and update content

### 2. Update Services
1. Go to **Services** tab in admin
2. Add, edit, or remove services
3. Choose from 25+ built-in icons

### 3. Add Projects
1. Go to **Projects** tab
2. Click "Add Project"
3. Upload an image or provide URL
4. Fill in title, category, description

### 4. Update Contact Info
1. Go to **Contact Info** tab
2. Update email, phone, address
3. Add social media links

### 5. Change Colors
Edit `public/css/main.css`:
```css
:root {
  --color-accent: #c9a96e;    /* Change gold accent */
  --color-bg: #0a0a0a;        /* Change background */
  --color-text: #f5f5f5;      /* Change text color */
}
```

### 6. Change Fonts
Edit the Google Fonts link in `views/index.ejs`:
```html
<link href="https://fonts.googleapis.com/css2?family=Your+Font&display=swap" rel="stylesheet">
```

Then update CSS variables:
```css
:root {
  --font-primary: 'Your Font', sans-serif;
  --font-display: 'Your Display Font', serif;
}
```

## Database Schema

### Tables
- **settings** - Key-value site settings
- **hero** - Hero section content
- **about** - About section content
- **services** - List of services
- **projects** - Portfolio projects
- **awards** - Awards/recognitions
- **contact** - Contact information
- **messages** - Contact form submissions

## Deployment

### Option 1: Traditional VPS
```bash
# Install PM2 globally
npm install -g pm2

# Start with PM2
pm2 start server.js --name studio375

# Save PM2 config
pm2 save
pm2 startup
```

### Option 2: Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

### Option 3: Railway/Render/Heroku
1. Push to GitHub
2. Connect to platform
3. Set environment variables
4. Deploy

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `JWT_SECRET` | JWT signing key | (required) |
| `ADMIN_PASSWORD_HASH` | Bcrypt hashed password | (required) |

## Security Notes

- Change the default JWT_SECRET in production
- Change the default admin password
- Use HTTPS in production
- The `.env` file should never be committed
- Rate limiting is enabled on API routes
- Helmet.js provides security headers

## License

MIT License - Feel free to use for personal or commercial projects.

## Credits

- Original design inspired by [Studio 375](https://375.studio)
- Fonts: Inter & Playfair Display (Google Fonts)
- Icons: Feather Icons (via SVG)
