import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, QrCode } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface RoomCodeProps {
  code: string;
  roomUrl?: string;
  className?: string;
}

export const RoomCode = ({ code, roomUrl, className }: RoomCodeProps) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      const textToCopy = roomUrl || code;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      toast({
        title: "Copied!",
        description: roomUrl ? "Room link copied to clipboard" : "Room code copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please copy the code manually",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className={cn("w-full max-w-sm mx-auto", className)}>
      <CardContent className="p-6 text-center space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Room Code</p>
          <div className="font-mono text-3xl font-bold tracking-widest text-game-primary">
            {code}
          </div>
        </div>
        
        {roomUrl && (
          <div>
            <p className="text-sm text-muted-foreground mb-2">Join Link</p>
            <div className="bg-muted p-2 rounded text-xs break-all text-muted-foreground">
              {roomUrl}
            </div>
          </div>
        )}
        
        <div className="space-y-2">
          <Button
            onClick={handleCopy}
            variant="outline"
            className="w-full"
            disabled={copied}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                {roomUrl ? "Copy Link" : "Copy Code"}
              </>
            )}
          </Button>
          
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              // For now, just show a placeholder. In a real app, you'd generate a QR code
              toast({
                title: "QR Code",
                description: "QR code feature would be implemented here",
              });
            }}
          >
            <QrCode className="w-4 h-4 mr-2" />
            Show QR Code
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};