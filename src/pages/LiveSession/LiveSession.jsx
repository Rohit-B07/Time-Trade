import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  MessageSquare,
  Clock,
  ShieldCheck,
  Send,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import './LiveSession.css';

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export default function LiveSession() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const {
    user,
    sessions,
    exchanges,
    skills,
    getStudent,
    completeExchange,
    showToast,
  } = useApp();

  // Find associated session and exchange
  const session = sessions.find((s) => s.roomId === roomId);
  const exchangeId = session?.exchangeId || roomId?.replace('room-', '');
  const exchange = exchanges.find((e) => e.id === exchangeId);
  const skill = skills.find((s) => s.id === (session?.skillId || exchange?.skillId));

  const teacher = getStudent(session?.teacherId || exchange?.providerId);
  const student = getStudent(session?.studentId || exchange?.requesterId);
  const isTeacher = user.id === teacher?.id;

  // Media & WebRTC state
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('initializing'); // 'initializing' | 'connecting' | 'connected' | 'disconnected'
  const [mediaError, setMediaError] = useState(null);

  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isSessionEnded, setIsSessionEnded] = useState(session?.status === 'ended');

  // Elapsed timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // DOM Refs
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const channelRef = useRef(null);
  const broadcastChannelRef = useRef(null);
  const chatMessagesEndRef = useRef(null);

  // Timer effect
  useEffect(() => {
    if (isSessionEnded) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isSessionEnded]);

  const formatTimer = (totalSecs) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Scroll chat to bottom
  useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---- Signaling Message Sender ----
  const sendSignal = useCallback(
    (signalData) => {
      const payload = {
        senderId: user.id,
        senderName: user.name,
        roomId,
        ...signalData,
      };

      // 1. If Supabase Realtime channel is connected
      if (channelRef.current && isSupabaseConfigured) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'webrtc-signal',
          payload,
        });
      }

      // 2. BroadcastChannel fallback for multi-tab testing
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage(payload);
      }
    },
    [user.id, user.name, roomId]
  );

  // ---- PeerConnection Setup ----
  const setupPeerConnection = useCallback(
    (stream) => {
      if (peerConnectionRef.current) {
        return peerConnectionRef.current;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      peerConnectionRef.current = pc;

      // Add local tracks to PC
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      // Handle remote tracks
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
          setConnectionStatus('connected');
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({ type: 'candidate', candidate: event.candidate });
        }
      };

      // Handle ICE connection state changes
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          setConnectionStatus('connected');
        } else if (pc.iceConnectionState === 'disconnected') {
          setConnectionStatus('disconnected');
        } else if (pc.iceConnectionState === 'failed') {
          setConnectionStatus('disconnected');
        }
      };

      return pc;
    },
    [sendSignal]
  );

  // ---- Signaling Handler ----
  const handleSignalMessage = useCallback(
    async (payload) => {
      if (payload.senderId === user.id) return; // Ignore own messages

      const pc = peerConnectionRef.current;

      try {
        if (payload.type === 'join') {
          // Another peer joined. If we have media, initiate offer
          setConnectionStatus('connecting');
          if (pc && localStream) {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendSignal({ type: 'offer', sdp: offer });
          }
        } else if (payload.type === 'offer') {
          setConnectionStatus('connecting');
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal({ type: 'answer', sdp: answer });
          }
        } else if (payload.type === 'answer') {
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            setConnectionStatus('connected');
          }
        } else if (payload.type === 'candidate') {
          if (pc && payload.candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
            } catch (candErr) {
              console.warn('[WebRTC] ICE candidate add error:', candErr);
            }
          }
        } else if (payload.type === 'chat') {
          // Received session chat message
          setMessages((prev) => [
            ...prev,
            {
              id: payload.messageId || `msg_${Date.now()}`,
              senderId: payload.senderId,
              senderName: payload.senderName,
              content: payload.content,
              timestamp: payload.timestamp,
            },
          ]);
        } else if (payload.type === 'session-ended') {
          setIsSessionEnded(true);
          showToast('The teaching session was concluded by the host.');
        }
      } catch (err) {
        console.error('[WebRTC] Signal handling error:', err);
      }
    },
    [user.id, localStream, sendSignal, showToast]
  );

  // ---- Initialize Media & Signaling ----
  useEffect(() => {
    let currentStream = null;

    async function initMedia() {
      try {
        setConnectionStatus('connecting');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        currentStream = stream;
        setLocalStream(stream);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        // Setup PC with local stream
        setupPeerConnection(stream);

        // Setup Signaling Channels
        // 1. Supabase Realtime Channel
        if (isSupabaseConfigured && supabase) {
          const channel = supabase.channel(`timetrade_room_${roomId}`);
          channelRef.current = channel;

          channel
            .on('broadcast', { event: 'webrtc-signal' }, ({ payload }) => {
              handleSignalMessage(payload);
            })
            .subscribe((status) => {
              if (status === 'SUBSCRIBED') {
                sendSignal({ type: 'join' });
              }
            });
        }

        // 2. BroadcastChannel for local cross-tab demo testing
        try {
          const bc = new BroadcastChannel(`timetrade_bc_${roomId}`);
          broadcastChannelRef.current = bc;
          bc.onmessage = (event) => {
            handleSignalMessage(event.data);
          };
          // Broadcast join message
          sendSignal({ type: 'join' });
        } catch {
          /* BroadcastChannel not available */
        }
      } catch (err) {
        console.warn('[WebRTC] Camera/Microphone access error:', err);
        setMediaError('Could not access camera/microphone. Please allow browser permissions.');
        setConnectionStatus('disconnected');
        // Still allow peer connection initialization for screen/chat fallback
        setupPeerConnection(null);
      }
    }

    initMedia();

    // Cleanup on unmount
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach((t) => t.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      if (channelRef.current && isSupabaseConfigured && supabase) {
        supabase.removeChannel(channelRef.current);
      }
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.close();
      }
    };
  }, [roomId, setupPeerConnection, handleSignalMessage, sendSignal]);

  // ---- Toggle Audio/Video Tracks ----
  const toggleMic = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !isMicOn;
      });
      setIsMicOn((prev) => !prev);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !isVideoOn;
      });
      setIsVideoOn((prev) => !prev);
    }
  };

  // ---- Send Chat Message ----
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isSessionEnded) return;

    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg = {
      id: `msg_${Date.now()}`,
      senderId: user.id,
      senderName: user.name,
      content: chatInput.trim(),
      timestamp: timeString,
    };

    setMessages((prev) => [...prev, newMsg]);
    sendSignal({
      type: 'chat',
      messageId: newMsg.id,
      content: newMsg.content,
      timestamp: timeString,
    });

    setChatInput('');
  };

  // ---- End Call & Settle Credits ----
  const handleCompleteSession = async () => {
    if (exchange) {
      const confirmed = window.confirm(
        'Are you sure you want to conclude this session? This will complete the exchange and permanently transfer 1 Time Credit per hour.'
      );
      if (!confirmed) return;

      sendSignal({ type: 'session-ended' });
      setIsSessionEnded(true);
      await completeExchange(exchange.id);
      navigate('/dashboard');
    } else {
      navigate('/dashboard');
    }
  };

  const handleLeaveCall = () => {
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
    }
    navigate('/exchanges');
  };

  // Security / Participant Authorization Check
  const isParticipant =
    user &&
    (!exchange || user.id === exchange.providerId || user.id === exchange.requesterId);

  if (!isParticipant) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center', maxWidth: '500px' }}>
        <div className="card" style={{ padding: '32px' }}>
          <AlertCircle size={40} className="text-danger" style={{ margin: '0 auto 16px' }} />
          <h3>Unauthorized Session Room</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '8px 0 24px' }}>
            You are not an authorized participant in this scheduled tutoring exchange.
            Live video session rooms are strictly private and restricted to the assigned tutor and learner.
          </p>
          <Link to="/dashboard" className="btn btn--primary">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="live-session-page">
      {/* Session Top Bar */}
      <header className="live-session-topbar">
        <div className="session-brand">
          <Link to="/dashboard" className="session-back-link">
            ← Dashboard
          </Link>
          <div className="session-title-box">
            <h1 className="session-title">{skill?.title || 'Live Tutoring Session'}</h1>
            <span className="session-room-badge">Room: {roomId}</span>
          </div>
        </div>

        <div className="session-meta-pill">
          <Clock size={16} className="text-emerald" />
          <span className="session-timer">{formatTimer(elapsedSeconds)}</span>
          <span className="session-rate-label">• 1 Time Credit / hr</span>
        </div>

        <div className="session-participants-pill">
          <div className="participant-chip">
            <span className="chip-role">Teacher:</span>
            <strong>{teacher?.name || 'Tutor'}</strong>
          </div>
          <span className="participant-divider">⇄</span>
          <div className="participant-chip">
            <span className="chip-role">Learner:</span>
            <strong>{student?.name || 'Student'}</strong>
          </div>
        </div>

        <div className="session-status-badge">
          <span
            className={`status-circle ${
              connectionStatus === 'connected'
                ? 'status-circle--green'
                : connectionStatus === 'connecting'
                ? 'status-circle--amber'
                : 'status-circle--red'
            }`}
          />
          <span>
            {connectionStatus === 'connected'
              ? 'Connected (Live)'
              : connectionStatus === 'connecting'
              ? 'Connecting Peer...'
              : 'Waiting for Peer'}
          </span>
        </div>
      </header>

      {/* Main Video Arena & Chat Panel */}
      <div className="live-session-body">
        {/* Video Stage */}
        <div className={`video-stage ${isChatOpen ? 'video-stage--with-chat' : ''}`}>
          {mediaError && (
            <div className="media-permission-alert">
              <AlertCircle size={18} />
              <span>{mediaError}</span>
            </div>
          )}

          <div className="video-tiles-grid">
            {/* Remote Peer Video Tile */}
            <div className="video-tile video-tile--remote">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="video-element"
              />
              {!remoteStream && (
                <div className="video-placeholder">
                  <div className="peer-avatar-circle">
                    {isTeacher ? student?.name?.charAt(0) : teacher?.name?.charAt(0) || 'P'}
                  </div>
                  <h3>
                    Waiting for {isTeacher ? student?.name || 'student' : teacher?.name || 'teacher'} to join...
                  </h3>
                  <p>
                    Share this room link or open in a second browser window to test live two-way WebRTC communication.
                  </p>
                </div>
              )}
              <div className="video-tile__label">
                <span>{isTeacher ? student?.name || 'Student Learner' : teacher?.name || 'Tutor Mentor'}</span>
                {remoteStream && <span className="label-live-tag">Remote Stream</span>}
              </div>
            </div>

            {/* Local Video Tile (Picture-in-picture) */}
            <div className={`video-tile video-tile--local ${!isVideoOn ? 'video-tile--camera-off' : ''}`}>
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="video-element video-element--local"
              />
              {!isVideoOn && (
                <div className="camera-off-overlay">
                  <VideoOff size={24} />
                  <span>Camera Off</span>
                </div>
              )}
              <div className="video-tile__label">
                <span>You ({user.name.split(' ')[0]})</span>
                {!isMicOn && <MicOff size={12} className="text-danger" />}
              </div>
            </div>
          </div>

          {/* Bottom Floating Call Controls */}
          <div className="session-call-controls">
            <button
              type="button"
              className={`call-control-btn ${!isMicOn ? 'call-control-btn--off' : ''}`}
              onClick={toggleMic}
              title={isMicOn ? 'Mute Microphone' : 'Unmute Microphone'}
              aria-label="Toggle microphone"
            >
              {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
            </button>

            <button
              type="button"
              className={`call-control-btn ${!isVideoOn ? 'call-control-btn--off' : ''}`}
              onClick={toggleVideo}
              title={isVideoOn ? 'Turn Off Camera' : 'Turn On Camera'}
              aria-label="Toggle camera"
            >
              {isVideoOn ? <VideoIcon size={20} /> : <VideoOff size={20} />}
            </button>

            <button
              type="button"
              className={`call-control-btn ${isChatOpen ? 'call-control-btn--active' : ''}`}
              onClick={() => setIsChatOpen((prev) => !prev)}
              title="Toggle Temporary Session Chat"
              aria-label="Toggle chat"
            >
              <MessageSquare size={20} />
            </button>

            {/* Conclude Session & Transfer Credits */}
            <button
              type="button"
              className="call-control-btn call-control-btn--settle"
              onClick={handleCompleteSession}
              title="Complete Exchange & Transfer Time Credits"
            >
              <CheckCircle2 size={18} />
              <span>Complete & Settle Credits</span>
            </button>

            {/* Leave Call */}
            <button
              type="button"
              className="call-control-btn call-control-btn--hangup"
              onClick={handleLeaveCall}
              title="Leave Room"
              aria-label="Leave call"
            >
              <PhoneOff size={20} />
            </button>
          </div>
        </div>

        {/* Temporary Private Session Chat Drawer */}
        {isChatOpen && (
          <aside className="session-chat-panel">
            <div className="chat-panel__header">
              <div className="chat-header-title">
                <MessageSquare size={16} className="text-emerald" />
                <strong>Temporary Session Chat</strong>
              </div>
              <span className="chat-retention-badge">Active Session Only</span>
            </div>

            <div className="chat-security-banner">
              <ShieldCheck size={14} className="text-emerald" />
              <span>Private between {teacher?.name?.split(' ')[0]} and {student?.name?.split(' ')[0]}. Messages expire when session ends.</span>
            </div>

            {/* Chat Messages Log */}
            <div className="chat-messages-scroll">
              {messages.length === 0 ? (
                <div className="chat-empty-state">
                  <p>No messages yet. Send resources, code snippets, or notes during this session!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`chat-bubble-wrap ${isMine ? 'chat-bubble-wrap--mine' : 'chat-bubble-wrap--peer'}`}
                    >
                      <div className="chat-bubble-meta">
                        <span className="bubble-author">{isMine ? 'You' : msg.senderName}</span>
                        <span className="bubble-time">{msg.timestamp}</span>
                      </div>
                      <div className="chat-bubble">{msg.content}</div>
                    </div>
                  );
                })
              )}
              <div ref={chatMessagesEndRef} />
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendMessage} className="chat-input-form">
              {isSessionEnded ? (
                <div className="chat-disabled-notice">
                  Session has ended. Messaging is closed.
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    className="chat-text-input"
                    placeholder="Type a message or code link..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="chat-send-btn"
                    disabled={!chatInput.trim()}
                    aria-label="Send message"
                  >
                    <Send size={16} />
                  </button>
                </>
              )}
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
