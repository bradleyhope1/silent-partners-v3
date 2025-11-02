# Silent Partners - Lombardi-style Network Visualizer

A modern, accessible web-based network visualization tool inspired by the work of Mark Lombardi, designed to reveal hidden connections between entities in complex networks.

## Features

### Core Functionality
- **Interactive Network Visualization**: Create and explore network diagrams with curved connections in the style of Mark Lombardi
- **Multiple Entity Types**: Support for persons, corporations, government entities, financial institutions, and organizations
- **Relationship Management**: Add and manage relationships between entities with different statuses (confirmed, suspected, former)
- **Dynamic Layouts**: Choose from force-directed, circular, radial, and timeline layouts
- **Export Capabilities**: Generate high-resolution artwork in multiple formats (square, landscape, print)
- **Data Import/Export**: Save and load network data in JSON format
- **Local Storage**: Save your work in browser storage

### New in Version 2.0

#### Security & Performance
- **XSS Protection**: All user input is properly sanitized to prevent cross-site scripting attacks
- **Lazy Loading**: Example networks are loaded on-demand to improve initial page load time
- **Optimized Build**: Modern build process with code minification and tree shaking
- **Error Handling**: Comprehensive error handling throughout the application

#### Code Quality
- **Modular Architecture**: Clean separation of concerns with ES6 modules
- **State Management**: Centralized state management with change notifications
- **Logging System**: Configurable logging with different levels (error, warn, info, debug)
- **Input Validation**: Comprehensive validation for all user inputs

#### Accessibility
- **ARIA Labels**: Full ARIA support for screen readers
- **Keyboard Navigation**: Improved keyboard accessibility
- **Semantic HTML**: Proper use of semantic HTML elements
- **Focus Management**: Proper focus management for modals and dropdowns

#### Developer Experience
- **Modern Build Tools**: Vite for fast development and optimized production builds
- **Code Linting**: ESLint configuration for code quality
- **Code Formatting**: Prettier for consistent code style
- **Testing Ready**: Infrastructure for unit and integration tests

## Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- npm, yarn, or pnpm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-org/silent-partners.git
cd silent-partners
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

3. Start the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

4. Open your browser to `http://localhost:3000`

### Building for Production

```bash
npm run build
# or
yarn build
# or
pnpm build
```

The built files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
# or
yarn preview
# or
pnpm preview
```

## Usage

### Adding Entities

1. Enter entity name and select type (person, corporation, government, financial, organization)
2. Set importance level (affects node size in visualization)
3. Optionally add a date for timeline layouts
4. Click "Add Entity"

### Creating Relationships

1. Select source and target entities from the dropdowns
2. Define relationship type (e.g., "Invested in", "Employed by")
3. Optionally add value (financial amount) and date information
4. Select relationship status (confirmed, suspected, former)
5. Click "Add Relationship"

### Changing Layouts

- **Force-Directed**: Physics-based layout that automatically positions nodes
- **Circular**: Arranges nodes in a circle
- **Radial**: Places the most connected node in the center
- **Timeline**: Arranges nodes chronologically (requires date information)

### Exporting Artwork

1. Click "Generate Artwork"
2. Add title, subtitle, and notes
3. Choose format:
   - **Square** (2400×2400): Optimized for Instagram
   - **Landscape** (2400×1350): Optimized for Twitter/Web
   - **Print** (2400×3000): High resolution for printing
4. Click "Download" to save the image

### Saving and Loading

- **Save to Browser**: Stores network data in browser's localStorage
- **Load from Browser**: Retrieves previously saved network
- **Export Data**: Downloads network as JSON file
- **Import Data**: Loads network from JSON file

## Project Structure

```
silent-partners/
├── public/                 # Static assets
│   ├── assets/
│   │   └── img/           # Images and icons
│   └── index.html         # Main HTML file
├── src/
│   ├── js/
│   │   ├── modules/       # Core modules
│   │   │   ├── state.js           # State management
│   │   │   ├── visualization.js   # D3.js visualization
│   │   │   ├── entities.js        # Entity management
│   │   │   ├── relationships.js   # Relationship management
│   │   │   ├── storage.js         # localStorage operations
│   │   │   ├── dataLoader.js      # Lazy data loading
│   │   │   └── eventHandlers.js   # Event handling
│   │   ├── utils/         # Utility functions
│   │   │   ├── constants.js   # Application constants
│   │   │   ├── logger.js      # Logging utility
│   │   │   ├── sanitizer.js   # Input sanitization
│   │   │   └── dom.js         # DOM helpers
│   │   └── main.js        # Application entry point
│   ├── data/              # Data files
│   │   └── examples.json  # Example networks
│   └── styles/            # CSS files
│       └── main.css       # Main stylesheet
├── tests/                 # Test files
├── dist/                  # Build output
├── package.json           # Dependencies and scripts
├── vite.config.js         # Vite configuration
├── .eslintrc.json         # ESLint configuration
├── .prettierrc.json       # Prettier configuration
└── README.md              # This file
```

## Development

### Code Style

The project uses ESLint and Prettier for code quality and formatting:

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

### Testing

```bash
# Run tests
npm test

# Run tests with UI
npm run test:ui
```

### Logging

The application uses a configurable logging system:

- **Production**: Only errors and warnings are logged
- **Development**: All log levels (debug, info, warn, error) are enabled

To change log level in development:

```javascript
import { logger } from './utils/logger.js';
logger.setLevel('DEBUG'); // or 'INFO', 'WARN', 'ERROR'
```

## Security

### Input Sanitization

All user input is sanitized before being displayed or stored:

- HTML special characters are escaped
- Input length is limited
- Dates are validated against expected format
- Numeric values are validated and clamped

### XSS Prevention

The application uses `textContent` instead of `innerHTML` for user-generated content to prevent XSS attacks.

### localStorage Security

While localStorage is convenient, be aware of its limitations:

- Data is not encrypted
- Data can be accessed by any script on the same domain
- Data persists until explicitly cleared

For sensitive data, consider using server-side storage with proper authentication.

## Browser Compatibility

The application is built with modern JavaScript (ES6+) and uses Vite for bundling. It supports:

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

For older browsers, the build process includes transpilation via Vite.

## Accessibility

The application follows WCAG 2.1 AA guidelines:

- All interactive elements have proper ARIA labels
- Keyboard navigation is fully supported
- Color contrast meets accessibility standards
- Screen reader support is comprehensive

## Example Networks

The application includes several pre-loaded example networks:

- **1MDB Scandal**: Key entities and relationships in the 1Malaysia Development Berhad scandal
- **BCCI Network**: Bank of Credit and Commerce International scandal
- **Epstein Network**: Jeffrey Epstein case relationships

## Attribution

> "The basic unit is the individual and the corporation, and the 'silent partners' are the covert relationships." — Mark Lombardi

Created with inspiration from Mark Lombardi's network diagrams and investigative journalism practices.

## License

MIT License - see LICENSE file for details

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting pull requests.

## Support

For issues, questions, or suggestions, please:

1. Check existing issues on GitHub
2. Create a new issue with detailed information
3. Contact us at silentpartners@projectbrazen.com

## Acknowledgments

- Mark Lombardi for pioneering network visualization in investigative art
- D3.js team for the excellent visualization library
- Project Brazen for supporting this project
