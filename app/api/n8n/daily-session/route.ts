import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { userEmail, firstName } = await request.json();

    // Validate input
    if (!userEmail) {
      return NextResponse.json(
        { error: 'User email is required' },
        { status: 400 }
      );
    }

    const n8nWebhookUrl = "https://pinfire.app.n8n.cloud/webhook/e357aa3f-7f0b-4213-9fff-d761965ee7af";

    // Prepare payload for n8n workflow
    const n8nPayload = {
      userEmail,
      firstName: firstName || 'User',
      timestamp: new Date().toISOString(),
      sessionType: 'daily-checkin',
      duration: 3, // 3-minute session
    };

    console.log('[v0] Sending request to n8n daily session workflow:', n8nPayload);

    // Call n8n workflow
    let n8nResponse;
    try {
      n8nResponse = await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(n8nPayload),
      });
    } catch (fetchError) {
      console.error('[v0] Network error calling n8n workflow:', fetchError);
      return NextResponse.json(
        { error: 'Network error calling n8n workflow' },
        { status: 503 }
      );
    }

    if (!n8nResponse.ok) {
      console.error('[v0] N8N workflow error:', {
        status: n8nResponse.status,
        statusText: n8nResponse.statusText,
      });
      return NextResponse.json(
        { error: 'Failed to get a response from n8n workflow.' },
        { status: 502 }
      );
    }

    let n8nResult;
    try {
      n8nResult = await n8nResponse.json();
    } catch (parseError) {
      console.error('[v0] Failed to parse n8n response as JSON:', parseError);
      return NextResponse.json(
        { error: 'Invalid response from n8n workflow.' },
        { status: 502 }
      );
    }

    console.log('[v0] N8N daily session workflow response:', n8nResult);
    console.log('[v0] N8N response keys:', Object.keys(n8nResult));
    console.log('[v0] N8N response.responseAudio exists:', !!n8nResult.responseAudio);
    console.log('[v0] N8N response.responseAudioBase64 exists:', !!n8nResult.responseAudioBase64);
    console.log('[v0] N8N response.audioData exists:', !!n8nResult.audioData);

    // Extract audio data from n8n response
    let responseAudioBase64 = null;

    if (n8nResult.responseAudio && typeof n8nResult.responseAudio === 'string') {
      responseAudioBase64 = n8nResult.responseAudio;
      console.log('[v0] Using n8nResult.responseAudio, length:', responseAudioBase64.length);
    } else if (n8nResult.responseAudioBase64 && typeof n8nResult.responseAudioBase64 === 'string') {
      responseAudioBase64 = n8nResult.responseAudioBase64;
      console.log('[v0] Using n8nResult.responseAudioBase64, length:', responseAudioBase64.length);
    } else if (n8nResult.audioData && typeof n8nResult.audioData === 'string') {
      responseAudioBase64 = n8nResult.audioData;
      console.log('[v0] Using n8nResult.audioData, length:', responseAudioBase64.length);
    } else {
      console.log('[v0] ⚠️ NO AUDIO DATA FOUND in n8n response!');
      console.log('[v0] Full n8nResult:', JSON.stringify(n8nResult, null, 2));
    }

    const finalResponse = {
      success: true,
      responseAudioBase64,
      responseText: n8nResult.responseText || n8nResult.message || '',
      metadata: {
        source: 'n8n-daily-session-workflow',
        processedAt: new Date().toISOString(),
        duration: 3,
      },
    };

    console.log('[v0] Returning to frontend - has audio:', !!responseAudioBase64);

    // Return the response
    return NextResponse.json(finalResponse);

  } catch (error) {
    console.error('[v0] Error processing daily session request:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Sorry, I encountered an error processing your request. Please try again.',
      },
      { status: 500 }
    );
  }
}
