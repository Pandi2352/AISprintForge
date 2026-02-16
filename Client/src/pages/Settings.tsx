import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings as SettingsIcon, Trash2, Send, Eye, EyeOff } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useAuth, useUI } from '@/hooks';
import { clearSelectedIntegrationProject, getSelectedIntegrationProject } from '@/lib';
import { userSettingsService } from '@/services';

export function Settings() {
  const { user } = useAuth();
  const { toast } = useUI();
  const selectedProject = useMemo(() => getSelectedIntegrationProject(), []);

  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [hasBotToken, setHasBotToken] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    const loadTelegramSettings = async () => {
      try {
        const res = await userSettingsService.getTelegramSettings();
        setTelegramChatId(res.data.chatId);
        setHasBotToken(res.data.hasBotToken);
      } catch {
        // Settings not configured yet — ignore
      }
    };
    void loadTelegramSettings();
  }, []);

  const clearSelection = () => {
    clearSelectedIntegrationProject();
    toast({
      title: 'Selected project cleared',
      variant: 'success',
    });
    window.location.reload();
  };

  const saveTelegramSettings = async () => {
    if (!telegramChatId.trim()) {
      toast({ title: 'Chat ID is required', variant: 'error' });
      return;
    }
    setIsSaving(true);
    try {
      const payload: { botToken?: string; chatId: string } = {
        chatId: telegramChatId.trim(),
      };
      if (telegramBotToken.trim()) {
        payload.botToken = telegramBotToken.trim();
      }
      const res = await userSettingsService.updateTelegramSettings(payload);
      setHasBotToken(res.data.hasBotToken);
      setTelegramBotToken('');
      toast({ title: 'Telegram settings saved', variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save settings';
      toast({ title: 'Save failed', message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const testTelegramConnection = async () => {
    setIsTesting(true);
    try {
      await userSettingsService.testTelegramConnection();
      toast({ title: 'Test message sent!', message: 'Check your Telegram chat.', variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Test failed';
      toast({ title: 'Telegram test failed', message, variant: 'error' });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="py-8">
      <div className="flex items-center gap-2">
        <SettingsIcon className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
      </div>
      <p className="mt-2 text-gray-600">Application and project-context settings.</p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">Account</h2>
        <div className="mt-3 grid gap-2 text-sm text-gray-700">
          <p>
            <span className="font-semibold">Name:</span> {user?.name ?? 'N/A'}
          </p>
          <p>
            <span className="font-semibold">Email:</span> {user?.email ?? 'N/A'}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">Selected Project Context</h2>
        <div className="mt-3 text-sm text-gray-700">
          {selectedProject ? (
            <>
              <p>
                <span className="font-semibold">Provider:</span> {selectedProject.provider}
              </p>
              <p>
                <span className="font-semibold">Project:</span> {selectedProject.project.fullName}
              </p>
              <p>
                <span className="font-semibold">Selected At:</span> {selectedProject.selectedAt}
              </p>
            </>
          ) : (
            <p>No project selected yet.</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={ROUTES.PROJECT_PICKER}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Choose Project
          </Link>
          <button
            onClick={clearSelection}
            className="inline-flex items-center rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            <Trash2 className="mr-1 h-4 w-4" />
            Clear Selected Project
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Send className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-gray-900">Telegram Bot Integration</h2>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Send generated sprint reports to a Telegram channel or group via bot.
        </p>

        <div className="mt-4 grid gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Bot Token {hasBotToken && !telegramBotToken && <span className="normal-case text-green-600">(configured)</span>}
            </label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder={hasBotToken ? 'Enter new token to replace existing' : 'Paste bot token from @BotFather'}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Chat ID
            </label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="e.g. -1001234567890"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => void testTelegramConnection()}
            disabled={isTesting || !hasBotToken || !telegramChatId.trim()}
            className="inline-flex items-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isTesting ? 'Sending...' : 'Test Connection'}
          </button>
          <button
            onClick={() => void saveTelegramSettings()}
            disabled={isSaving || !telegramChatId.trim()}
            className="inline-flex items-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-800">
          <p className="font-semibold">How to set up:</p>
          <ol className="mt-1 list-inside list-decimal space-y-1">
            <li>Open Telegram and search for <strong>@BotFather</strong></li>
            <li>Send <code>/newbot</code> and follow the prompts to create a bot</li>
            <li>Copy the bot token and paste it above</li>
            <li>Add the bot to your target channel/group as an admin</li>
            <li>Get the Chat ID (forward a message from the group to <strong>@userinfobot</strong>, or use <code>-100</code> prefix for supergroups)</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
