import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { getOtaPlatformSettings, getOtaSettings, updateOtaPlatformSettings, updateOtaSettings } from "@/lib/settings";
import { toast } from "../ui/use-toast";

export default function OtaSettings() {
    const [otaIntegrations, setOtaIntegrations] = useState<any>({
    enabled: false,
  });
  const [otaLoading, setOtaLoading] = useState(true);
  const [otaSaving, setOtaSaving] = useState(false);
  const [otaPlatforms, setOtaPlatforms] = useState<any>([]);

  useEffect(() => {
    setOtaLoading(true);
    Promise.all([ 
      getOtaSettings().then((o: any[] = []) => o as any[]),
      getOtaPlatformSettings().then((ot: any[] = []) => ot as any[]),
    ]).then(([otaData, otaPlatformsData]: [any, any]) => {
      if (otaData) {
        setOtaIntegrations(otaData);
      }
      if (otaPlatformsData) {
        setOtaPlatforms(otaPlatformsData);
      }
    }).finally(()=> setOtaLoading(false));
  }, []);

  const handleOtaChange = (platform: {id: Number, enabled: boolean, name: string, apiKey: string, hotelId: string}, key: string, value: any) => {
      setOtaPlatforms((prev: any) => (
        prev.map((p: any) => {
            if (p.id === platform.id) {
              return {
                ...p,
                [key]: value, 
              }
            }
            return p;
        })
      ));
    };
    const handleOtaEnableAll = (enabled: boolean) => {
      setOtaIntegrations((prev: any) => ({
        ...prev,
        enabled,
      }));
    };
    const handleOtaSave = async () => {
      setOtaSaving(true);
      try {
        await updateOtaSettings(otaIntegrations);
        await Promise.all(otaPlatforms.map(async (platform: any) => {
          await updateOtaPlatformSettings(platform.id, otaPlatforms[platform]);
        }));
        toast({ title: 'Saved', description: 'OTA integrations updated' });
      } catch {
        toast({ title: 'Error', description: 'Failed to save OTA integrations', variant: 'destructive' });
      } finally {
        setOtaSaving(false);
      }
    };
  return (
    <Card>
            <CardHeader>
              <CardTitle>OTA Integrations</CardTitle>
              <CardDescription>Connect and manage your OTA (Online Travel Agency) platforms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {otaLoading ? (
                <div>Loading OTA integrations...</div>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-4">
                    <Switch id="ota-enabled" checked={otaIntegrations.enabled} onCheckedChange={handleOtaEnableAll} />
                    <Label htmlFor="ota-enabled">Enable All OTA Integrations</Label>
                  </div>
                  {otaPlatforms.length > 0 && otaPlatforms.map((platform: any) => (
                    <div key={platform.id} className="border rounded p-4 mb-2">
                      <div className="flex items-center gap-2 mb-2">
                        <Switch
                          id={`ota-${platform.id}-enabled`}
                          checked={platform.enabled}
                          onCheckedChange={v => handleOtaChange(platform, 'enabled', v)}
                          disabled={!otaIntegrations.enabled}
                        />
                        <Label htmlFor={`ota-${platform}-enabled`} className="font-semibold capitalize">{platform.name}</Label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label>API Key</Label>
                          <Input
                            value={platform.apiKey}
                            onChange={e => handleOtaChange(platform, 'apiKey', e.target.value)}
                            disabled={!otaIntegrations.enabled || !platform.enabled}
                          />
                        </div>
                        <div>
                          <Label>Hotel ID</Label>
                          <Input
                            value={platform.hotelId}
                            onChange={e => handleOtaChange(platform, 'hotelId', e.target.value)}
                            disabled={!otaIntegrations.enabled || !platform.enabled}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button onClick={handleOtaSave} disabled={otaSaving || otaLoading}>
                {otaSaving ? 'Saving...' : 'Save OTA Integrations'}
              </Button>
            </CardFooter>
          </Card>
  );
}