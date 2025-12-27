# PPCall - P2P Calling App

A peer-to-peer calling application built with Electron and WebRTC. This app enables direct video and audio communication between users without requiring a central server for media streaming.

## Features

- 🎥 Video and audio calling
- 🔒 Peer-to-peer connection (no media server required)
- 🎨 Modern, responsive UI
- 📱 Works on Windows (Electron)
- 🔌 WebSocket-based signaling server

## Important Note About Android

**Electron does not run natively on Android.** Electron is a desktop framework. For Android support, you have these options:

1. **Web App**: Use the same WebRTC code in a web browser on Android
2. **React Native**: Create a native Android app using React Native with similar WebRTC code
3. **Native Android**: Build a native Android app using Java/Kotlin with WebRTC libraries

The signaling server and WebRTC logic can be reused across platforms.

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- A webcam and microphone

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

## Running the Application

### Step 1: Start the Signaling Server

The signaling server is required for establishing WebRTC connections. Open a terminal and run:

```bash
npm run signaling
```

Or directly:
```bash
node signaling-server.js
```

The server will start on `http://localhost:3000` (or the port specified in the PORT environment variable).

### Step 2: Start the Electron App

In a new terminal window, run:

```bash
npm start
```

For development mode with DevTools:
```bash
npm run dev
```

## Usage

1. **Start the signaling server** (see above)

2. **Launch the Electron app** (see above)

3. **Connect to the signaling server**:
   - Enter the signaling server URL (default: `http://localhost:3000`)
   - Enter a Room ID (e.g., "room123")
   - Click "Connect"

4. **Start a call**:
   - Click the "Call" button to initiate a call
   - Share the Room ID with another user
   - The other user should connect to the same room and will automatically join the call

5. **During a call**:
   - Use the video/audio toggle buttons to mute/unmute
   - Click "Hang Up" to end the call

## Building for Production

To create a distributable Windows executable:

```bash
npm run build:win
```

The built application will be in the `dist` folder.

## How It Works

1. **Signaling Server**: A WebSocket server that helps two peers discover each other and exchange connection information (offers, answers, ICE candidates).

2. **WebRTC**: Once the signaling is complete, the peers establish a direct peer-to-peer connection using WebRTC. All media (video/audio) flows directly between the two peers without going through a server.

3. **SimplePeer**: A library that simplifies WebRTC peer connection management.

## Troubleshooting

- **Camera/Microphone not working**: Check browser permissions and ensure no other app is using the camera/microphone
- **Connection fails**: Ensure the signaling server is running and accessible
- **Can't see remote video**: Check firewall settings and ensure both users are on the same network or have proper NAT traversal
- **Port already in use**: Change the PORT environment variable for the signaling server

## Security Considerations

- The signaling server should be secured in production (HTTPS/WSS)
- Consider implementing authentication for rooms
- Validate and sanitize all user inputs
- Use STUN/TURN servers for better NAT traversal in production

## License

MIT

