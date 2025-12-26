import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

interface Message {
  role: string;
  content: string;
}

const VIDEO_URL_PATTERNS = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/,
  /vimeo\.com\/(\d+)/,
  /(?:tiktok\.com\/@[\w.-]+\/video\/|vm\.tiktok\.com\/)(\d+)/,
  /(?:instagram\.com\/(?:p|reel|tv)\/)([\w-]+)/,
  /twitter\.com\/\w+\/status\/(\d+)/,
  /facebook\.com\/.*\/videos\/(\d+)/,
];

function extractVideoUrl(text: string): string | null {
  for (const pattern of VIDEO_URL_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return match[0];
    }
  }

  const urlPattern = /(https?:\/\/[^\s]+)/g;
  const urls = text.match(urlPattern);
  if (urls && urls.length > 0) {
    return urls[0];
  }

  return null;
}

function isVideoRequest(text: string): boolean {
  const keywords = [
    "video",
    "download",
    "grab",
    "fetch",
    "get",
    "youtube",
    "vimeo",
    "tiktok",
    "instagram",
  ];
  return keywords.some((keyword) => text.toLowerCase().includes(keyword));
}

async function sendToN8nWorkflow(videoUrl: string, userMessage: string) {
  const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!n8nWebhookUrl) {
    return {
      success: false,
      message: "n8n webhook URL not configured. Please set N8N_WEBHOOK_URL environment variable.",
    };
  }

  try {
    const response = await axios.post(
      n8nWebhookUrl,
      {
        videoUrl,
        userMessage,
        timestamp: new Date().toISOString(),
      },
      {
        timeout: 10000,
      }
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error("n8n webhook error:", error);
    return {
      success: false,
      message: "Failed to send request to n8n workflow",
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { message, history } = await request.json();

    const videoUrl = extractVideoUrl(message);

    if (videoUrl) {
      const n8nResult = await sendToN8nWorkflow(videoUrl, message);

      if (n8nResult.success) {
        return NextResponse.json({
          message: `Great! I've sent the video URL to the n8n workflow for processing.\n\nVideo URL: ${videoUrl}\n\nThe workflow will handle downloading and processing the video. You'll be notified when it's complete.`,
          videoData: {
            url: videoUrl,
            status: "Processing via n8n workflow",
            ...(n8nResult.data || {}),
          },
        });
      } else {
        return NextResponse.json({
          message: `I found a video URL: ${videoUrl}\n\nHowever, there was an issue connecting to the n8n workflow: ${n8nResult.message}\n\nPlease check your n8n configuration.`,
          videoData: {
            url: videoUrl,
            status: "Failed to process",
          },
        });
      }
    }

    if (isVideoRequest(message)) {
      return NextResponse.json({
        message:
          "I can help you grab videos! Please provide a video URL from platforms like:\n\n• YouTube\n• Vimeo\n• TikTok\n• Instagram\n• Twitter\n• Facebook\n\nJust paste the URL and I'll process it through the n8n workflow.",
      });
    }

    return NextResponse.json({
      message:
        "I'm a video grabbing assistant integrated with n8n workflows. I can help you download videos from various platforms.\n\nTo get started, paste a video URL or ask me about video downloading!",
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { message: "An error occurred processing your request." },
      { status: 500 }
    );
  }
}
