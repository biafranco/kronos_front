"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { notifyActivityChanged } from "./use-activity-refresh";
import { aiApi } from "@/lib/api/ai";

import type {
  AIConversation,
  AIMessage,
  AISuggestion,
} from "@/lib/types/ai";

export function useAI() {
  const [conversations, setConversations] =
    useState<AIConversation[]>([]);

  const [conversationId, setConversationId] =
    useState<string | null>(null);

  const [messages, setMessages] =
    useState<AIMessage[]>([]);

  const [moreConversations, setMoreConversations] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = useRef(false);
  const pendingRequest = useRef<{ conversationId: string; text: string; id: string } | null>(null);

  function handleError(error: unknown) {
    setError(
      error instanceof Error
        ? error.message
        : "Não foi possível acessar o assistente."
    );
  }

  const reload = useCallback(async () => {
    const data = await aiApi.listConversations();
    setConversations(data);
    setMoreConversations(data.length === 30);
    return data;
  }, []);

  useEffect(() => {
    async function initialize() {
      busy.current = true;

      try {
        const data = await reload();

        if (data.length > 0) {
          const conversation =
            await aiApi.getConversation(data[0].id);

          setConversationId(conversation.id);
          setMessages(conversation.messages ?? []);
        }
      } catch (error) {
        handleError(error);
      } finally {
        busy.current = false;
        setLoading(false);
      }
    }

    void initialize();
  }, [reload]);

  async function loadMoreConversations() {
    const last = conversations.at(-1)
    if (!last || !moreConversations || busy.current) return
    busy.current = true
    setLoading(true)
    try {
      const page = await aiApi.listConversations(last.id)
      setConversations(current => {
        const seen = new Set(current.map(item => item.id))
        return [...current, ...page.filter(item => !seen.has(item.id))]
      })
      setMoreConversations(page.length === 30)
    } catch (error) {
      handleError(error)
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  async function selectConversation(id: string) {
    if (busy.current) return;

    busy.current = true;
    setLoading(true);
    setError(null);

    try {
      const conversation =
        await aiApi.getConversation(id);

      setConversationId(conversation.id);
      setMessages(conversation.messages ?? []);
    } catch (error) {
      handleError(error);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function newConversation() {
    if (busy.current) return;

    setConversationId(null);
    setMessages([]);
    setError(null);
  }

  async function sendMessage(content: string) {
    const text = content.trim();

    if (!text || busy.current) return false;

    busy.current = true;
    setSending(true);
    setError(null);

    try {
      let id = conversationId;

      if (!id) {
        const conversation =
          await aiApi.createConversation();

        id = conversation.id;
        setConversationId(id);
      }

      if (pendingRequest.current?.conversationId !== id || pendingRequest.current.text !== text) {
        pendingRequest.current = { conversationId: id, text, id: crypto.randomUUID() };
      }

      const response = await aiApi.sendMessage(id, text, pendingRequest.current.id);
      pendingRequest.current = null;
      setMessages(previous => [
        ...previous,
        ...[response.userMessage, response.assistantMessage].filter(
          message => !previous.some(existing => existing.id === message.id)
        ),
      ]);
      if (response.activityCreated) notifyActivityChanged();

      try {
        await reload();
      } catch {
        // A mensagem já foi salva.
        // Uma falha na listagem não invalida o envio.
      }

      return true;
    } catch (error) {
      handleError(error);
      return false;
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  async function removeConversation(id: string) {
    if (busy.current) return false;

    busy.current = true;
    setLoading(true);
    setError(null);

    try {
      await aiApi.removeConversation(id);

      setConversations((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
      }

      return true;
    } catch (error) {
      handleError(error);
      return false;
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function updateSuggestion(updated: AISuggestion) {
    setMessages(previous => previous.map(message => ({
      ...message,
      suggestions: message.suggestions?.map(suggestion =>
        suggestion.id === updated.id ? updated : suggestion
      ),
    })));
  }

  return {
    conversations,
    moreConversations,
    loadMoreConversations,
    conversationId,
    messages,
    loading,
    sending,
    error,
    reload,
    newConversation,
    selectConversation,
    sendMessage,
    removeConversation,
    updateSuggestion,
  };
}