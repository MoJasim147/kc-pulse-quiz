import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface Room {
  id: string;
  name: string;
  code: string;
  admin_id: string;
  status: 'WAITING' | 'QUESTION_ACTIVE' | 'SCOREBOARD' | 'FINISHED';
  current_question_index: number;
  question_time_limit: number;
  show_leaderboard: boolean;
}

interface Participant {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  score: number;
  joined_at: string;
}

interface Answer {
  id: string;
  room_id: string;
  question_id: string;
  user_id: string;
  answer: string;
  is_correct: boolean;
  points_earned: number;
  time_taken: number;
  submitted_at: string;
}

export const useRoomRealtime = (roomId: string) => {
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!roomId) return;

    const roomChannel = supabase.channel(`room-${roomId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${roomId}`
      }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setRoom(payload.new as Room);
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: `room_id=eq.${roomId}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setParticipants(prev => [...prev, payload.new as Participant]);
        } else if (payload.eventType === 'UPDATE') {
          setParticipants(prev => prev.map(p => 
            p.id === payload.new.id ? payload.new as Participant : p
          ));
        } else if (payload.eventType === 'DELETE') {
          setParticipants(prev => prev.filter(p => p.id !== payload.old.id));
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'answers',
        filter: `room_id=eq.${roomId}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setAnswers(prev => [...prev, payload.new as Answer]);
        } else if (payload.eventType === 'UPDATE') {
          setAnswers(prev => prev.map(a => 
            a.id === payload.new.id ? payload.new as Answer : a
          ));
        }
      })
      .subscribe();

    setChannel(roomChannel);

    // Initial data fetch
    const fetchInitialData = async () => {
      const [roomRes, participantsRes, answersRes] = await Promise.all([
        supabase.from('rooms').select('*').eq('id', roomId).single(),
        supabase.from('participants').select('*').eq('room_id', roomId),
        supabase.from('answers').select('*').eq('room_id', roomId)
      ]);

      if (roomRes.data) setRoom(roomRes.data);
      if (participantsRes.data) setParticipants(participantsRes.data);
      if (answersRes.data) setAnswers(answersRes.data);
    };

    fetchInitialData();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [roomId]);

  return { room, participants, answers };
};