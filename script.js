// Variable Declarations
let peer;
let localStream;
let currentCall;
let dataConnection; // For Chat

const setupContainer = document.getElementById('setup-container');
const videoContainer = document.getElementById('video-container');
const localVideo = document.getElementById('local-video');
const remoteVideo = document.getElementById('remote-video');

// 1. Initialize PeerJS
function initPeer(userId) {
    peer = new Peer(userId);

    peer.on('open', (id) => {
        document.getElementById('my-id-display').innerText = `Your ID: ${id}`;
        console.log('My peer ID is: ' + id);
    });

    // Handle Incoming Calls
    peer.on('call', (call) => {
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then((stream) => {
                localStream = stream;
                localVideo.srcObject = stream;
                call.answer(stream); // Answer with our stream
                handleCall(call);
            }).catch(err => alert("Failed to get local stream: " + err));
    });

    // Handle Incoming Chat Connection
    peer.on('connection', (conn) => {
        dataConnection = conn;
        setupChatListeners();
    });

    peer.on('error', (err) => {
        alert("PeerJS Error: " + err.type);
        console.error(err);
    });
}

// 2. Start a Call
document.getElementById('call-btn').addEventListener('click', () => {
    const remoteId = document.getElementById('remote-id-input').value;
    if (!remoteId) return alert("Enter an ID to call");

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then((stream) => {
            localStream = stream;
            localVideo.srcObject = stream;
            
            // Initiate Call
            const call = peer.call(remoteId, stream);
            handleCall(call);

            // Initiate Chat Connection
            dataConnection = peer.connect(remoteId);
            setupChatListeners();
        })
        .catch(err => alert("Camera/Mic access denied: " + err));
});

function handleCall(call) {
    currentCall = call;
    setupContainer.classList.add('hidden');
    videoContainer.classList.remove('hidden');

    call.on('stream', (remoteStream) => {
        remoteVideo.srcObject = remoteStream;
    });

    call.on('close', () => {
        endCall();
    });
}

// 3. UI Controls
document.getElementById('set-id-btn').addEventListener('click', () => {
    const customId = document.getElementById('peer-id-input').value;
    if (customId) initPeer(customId);
    else alert("Please enter an ID");
});

// Toggle Audio
document.getElementById('toggle-mic').addEventListener('click', (e) => {
    const enabled = localStream.getAudioTracks()[0].enabled;
    localStream.getAudioTracks()[0].enabled = !enabled;
    e.currentTarget.classList.toggle('active');
});

// Toggle Video
document.getElementById('toggle-video').addEventListener('click', (e) => {
    const enabled = localStream.getVideoTracks()[0].enabled;
    localStream.getVideoTracks()[0].enabled = !enabled;
    e.currentTarget.classList.toggle('active');
});

// Screen Share
document.getElementById('share-screen').addEventListener('click', async (e) => {
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const videoTrack = screenStream.getVideoTracks()[0];
        
        // Replace the video track in the sender
        const sender = currentCall.peerConnection.getSenders().find(s => s.track.kind === 'video');
        sender.replaceTrack(videoTrack);
        
        localVideo.srcObject = screenStream;

        videoTrack.onended = () => {
            sender.replaceTrack(localStream.getVideoTracks()[0]);
            localVideo.srcObject = localStream;
        };
    } catch (err) {
        console.error("Screen share error: " + err);
    }
});

// Theme Toggle
document.getElementById('theme-toggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});

// End Call
function endCall() {
    if (currentCall) currentCall.close();
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    location.reload(); // Simplest way to reset state
}
document.getElementById('end-call-btn').addEventListener('click', endCall);

// 4. Chat Logic
function setupChatListeners() {
    dataConnection.on('data', (data) => {
        displayMessage('Remote', data);
    });
}

document.getElementById('send-chat-btn').addEventListener('click', sendMessage);
document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

function sendMessage() {
    const msg = document.getElementById('chat-input').value;
    if (msg && dataConnection) {
        dataConnection.send(msg);
        displayMessage('You', msg);
        document.getElementById('chat-input').value = '';
    }
}

function displayMessage(sender, msg) {
    const msgDiv = document.createElement('div');
    msgDiv.innerHTML = `<b>${sender}:</b> ${msg}`;
    document.getElementById('chat-messages').appendChild(msgDiv);
}

document.getElementById('toggle-chat').addEventListener('click', () => {
    document.getElementById('chat-sidebar').classList.toggle('hidden');
});