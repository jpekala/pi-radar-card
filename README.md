# Pi Radar Card

See which side detected motion at a glance. This Home Assistant dashboard card pairs with [Pi Radar](https://github.com/jpekala/pi-radar), a local Raspberry Pi radar dashboard. Use one motion binary sensor for the front or add a second for the rear.

![Simulated Pi Radar Card showing a clear front and motion behind the sensor](docs/preview.png)

*Simulated preview with synthetic sensor states.*

## What you need

- Home Assistant with one or two existing motion binary sensors.
- For native Pi Radar motion entities: a running Pi Radar installation (v0.3.0 or later), a local MQTT broker, and Home Assistant's MQTT integration with discovery enabled.
- For other motion binary sensors, neither Pi Radar nor MQTT is required.

The card reads Home Assistant's entity states. It does not connect to the Pi or broker directly, publish MQTT messages, or need broker credentials.

### Release compatibility

| Pi Radar version | Home Assistant integration |
| --- | --- |
| [v0.2.0](https://github.com/jpekala/pi-radar/releases/tag/v0.2.0) and earlier | No built-in MQTT discovery; use existing Home Assistant binary sensors if available. |
| [v0.3.0](https://github.com/jpekala/pi-radar/releases/tag/v0.3.0) | Optional MQTT discovery for combined, front and rear motion. Broker login is memory-only and must be entered again after Pi Radar restarts. |
| [v0.3.1](https://github.com/jpekala/pi-radar/releases/tag/v0.3.1) | Same motion entities, plus optional encrypted saved login and automatic reconnect after service restart or reboot on supported hosts. |
| [v0.3.2](https://github.com/jpekala/pi-radar/releases/tag/v0.3.2) (recommended published release) | Same directional entities; verified MQTT TLS on 8883, explicit opt-in for plaintext on 1883, separate local admin key and hardened rediscovery. |

[Pi Radar Card v0.1.1](https://github.com/jpekala/pi-radar-card/releases/tag/v0.1.1) continues to read these directional Home Assistant binary sensors and fixes the motion entity picker fallback. The original v0.1.0 manual resource installation was tested on Home Assistant 2026.12.2; that is not a declared minimum Home Assistant version. The card also works independently with other motion binary sensors.

**Released in v0.3.2:** Home Assistant rediscovery coalesces startup notifications, spaces retries, checks output completion and recovers from stalled output. The independent local MQTT admin key protects setup controls. These features are not in v0.3.1. Follow documentation for your installed version.

### Set up Pi Radar MQTT (optional)

MQTT is disabled by default. On the Pi, install or upgrade to the published [Pi Radar v0.3.2](https://github.com/jpekala/pi-radar/releases/tag/v0.3.2), following its [version-specific setup guide](https://github.com/jpekala/pi-radar/blob/v0.3.2/README.md#home-assistant). Preserve the existing installation ID and service settings during upgrades.

1. Ensure Home Assistant is connected to the same local MQTT broker and discovery is enabled. With default topics, give the Pi a dedicated broker account permitted to publish its own `homeassistant/device/pi_radar_<id>/config` and `pi-radar/v1/<id>/#` topics and subscribe to `homeassistant/status`. Replace `<id>` with the Pi's installation ID (stored in `$XDG_STATE_HOME/pi-radar/mqtt-id`, normally `~/.local/state/pi-radar/mqtt-id`). Restrict publishing to `homeassistant/status` to Home Assistant.
2. In the Pi Radar checkout, install the optional dependency in a virtual environment (install `python3-venv` first if needed):

   ```sh
   python3 -m venv .venv
   .venv/bin/python -m pip install --only-binary=:all: --require-hashes -r requirements-mqtt.txt
   ```

3. Enable the loopback MQTT administration listener. For a foreground run, stop the existing radar service first to release its serial ports, then run `.venv/bin/python -B radar.py --mqtt-admin-port 18087`. For a boot service, follow the [user-service drop-in instructions](https://github.com/jpekala/pi-radar/blob/v0.3.2/README.md#enable-local-setup), then reload and restart the service. If using a different unused admin port, adjust both ends of the tunnel.
4. From your computer, use a verified SSH connection to the Pi and keep this tunnel open:

   ```sh
   ssh -N -L 127.0.0.1:18087:127.0.0.1:18087 USER@PI_ADDRESS
   ```

   Replace the user and address. Open `http://127.0.0.1:18087/#config`. Unlock MQTT settings with the separate local admin key as documented in the v0.3.2 guide. Enter the broker host (for example, `broker.local`, without scheme or port), select **8883 — TLS (recommended)**, and enter the dedicated broker login. Review Home Assistant's Recorder settings, acknowledge the history choice, and select **Connect**. The history choice does not configure Recorder. Keep the administration listener on loopback.
5. In Home Assistant, open **Settings → Devices & services → MQTT** and locate the Pi Radar device. Verify **Front motion**, **Rear motion**, and **Motion** (combined). The rear entity is unavailable when Dual Radar is disabled. Test each enabled sensor before installing the card.

**Local network only:** In v0.3.2, TLS on 8883 verifies the broker certificate chain and hostname/IP SAN; there is no fallback to 1883. If you explicitly select plaintext 1883, credentials and motion data travel unencrypted. Use a restricted account and reserved broker IP, with no Internet exposure. Follow the release guide for a private CA, if used. For persistent login, supported hosts can use **Remember login on this Pi** and verify **Saved login enabled**. An older unmarked saved login pauses until you unlock Config, choose the transport and explicitly replace the login. Encryption at rest does not protect a compromised Pi. See the [reboot reconnect and downgrade guidance](https://github.com/jpekala/pi-radar/blob/v0.3.2/README.md#optional-reboot-reconnect-031).

<!-- ha-marketplace:exclude-start -->
## Install the card

Choose one installation method to avoid registering the module twice.

### Home Assistant Marketplace (default catalog)

[![Open Pi Radar Card in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=jpekala&repository=pi-radar-card&category=plugin)

In **Settings → Marketplace**, search for **Pi Radar Card** under Dashboard. If it is not listed yet, use **Add from link** with `https://github.com/jpekala/pi-radar-card` and select the Dashboard category if prompted. Install the card once and refresh the browser. If you manage dashboard resources in YAML, follow the resource instructions shown during installation.

The [HACS default catalog submission](https://github.com/hacs/default/pull/16414) was accepted on December 28, 2026. Catalog availability can lag by up to eight hours. If Marketplace is unavailable, use the manual installation method.

### Manual installation

1. Download the released [pi-radar-card.js](https://github.com/jpekala/pi-radar-card/releases/download/v0.1.1/pi-radar-card.js).
2. Copy the file to the Home Assistant configuration directory's `www/` folder (for example, `/config/www/pi-radar-card.js`). Create that folder if needed; restart Home Assistant if a newly created `www` folder is not being served.
3. In dashboard resources, register `/local/pi-radar-card.js` with resource type **JavaScript module**. For YAML-managed resources, add the same URL with `type: module` to your existing resources list.
4. Reload the dashboard/browser. Do not add another resource if the Marketplace installation has already registered the module.
<!-- ha-marketplace:exclude-end -->

## Configure the card

1. Edit a dashboard, choose **Add card**, and search for **Pi Radar**.
2. Select the **Front motion** binary sensor for the module facing forward. The editor may suggest an entity; verify it belongs to the correct Pi. Do not select **Motion** (combined) as a directional sensor.
3. For a second module, choose its separate **Rear motion** binary sensor. Leave Rear set to **None** for a single module.
4. Save the card. Check each side against the matching entity in Home Assistant.

Pi Radar supplies an installation-specific default entity ID, such as `binary_sensor.pi_radar_a1b2c3d4e5f607_front_motion`. Home Assistant can rename these IDs or add suffixes, so find the actual IDs under the MQTT device or in **Developer tools → States**. Preserve the Pi's `mqtt-id` on upgrades to keep its discovery identity.

### Example YAML

Single front module:

```yaml
type: custom:pi-radar-card
front: binary_sensor.pi_radar_a1b2c3d4e5f607_front_motion
```

Dual module:

```yaml
type: custom:pi-radar-card
front: binary_sensor.pi_radar_a1b2c3d4e5f607_front_motion
rear: binary_sensor.pi_radar_a1b2c3d4e5f607_rear_motion
```

The entity IDs above are examples, not fixed names. Substitute your actual `binary_sensor.*` IDs. The `front` key is required; `rear` is optional and must be different from `front`. Omit `rear` entirely to hide the rear wedge.

**Motion** means the entity is on. **Clear** means it is off. A dashed gray **Unavailable** wedge indicates an unknown, missing, or unavailable entity. Each wedge updates independently. The rings are decorative. The wedges show module direction and leave the side blind areas visible. The card does not report exact positions, occupancy, or headcount.

With Pi Radar's MQTT publisher, a healthy stream clears after five seconds of quiet. If an enabled radar feed is stale, that direction and the combined sensor become unavailable; the other healthy direction can continue reporting. An interrupted MQTT stream can take up to the 15-second expiry window to appear unavailable. The card itself imposes no motion timeout and simply reflects the entity state.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Pi Radar card missing or custom element does not exist | Check that the release JavaScript is registered once as a module. For a manual installation, open `/local/pi-radar-card.js` on your Home Assistant server to check that it is served. Reload the dashboard and clear stale browser cache if needed. |
| Marketplace does not find the card | The default catalog entry was accepted, but it can take time to appear. Refresh the catalog, or use Add from link with the repository URL; install manually only if needed. |
| MQTT entities are missing | Verify Pi Radar is v0.3.0 or later, the optional MQTT dependency and admin listener are enabled, Pi Radar is connected, and Home Assistant uses the same broker with discovery enabled. Check the publisher's permission to publish its retained discovery topic; check that Home Assistant can read it. Look in the MQTT integration before configuring the card. |
| A sensor cannot be selected or the card says to select a front sensor | Use the exact Home Assistant `binary_sensor.*` ID, not an MQTT topic, device name, or combined sensor in place of a directional one. Front is required; rear must be distinct. |
| Rear is unavailable with one module | Expected when Dual Radar is off. Remove the `rear` key or choose None. With two modules, check Dual Radar and the rear serial feed in Pi Radar. |
| A wedge is gray or shows the wrong side | Compare the exact selected entity in Developer tools → States. Check mounting, live radar feed, and front/rear assignments. Unknown or unavailable is not Clear. |
| Motion remains on briefly after movement stops | Allow five seconds of healthy quiet for Pi Radar's motion state to clear. Check the Home Assistant entity before blaming the card. A still person may not be detected. |
| Sensors unavailable after Pi or service restart | v0.3.0 and memory-only installations need manual MQTT login again. For saved logins, check the service, supported credential store, reserved broker address and whether Disconnect paused reconnect. On v0.3.2, unlock local Config, select the original transport to resume, or replace an older unmarked/mismatched login explicitly. |
| Sensors unavailable after Home Assistant restarts | Check broker connectivity and `homeassistant/status` delivery to Pi Radar, its retained discovery topic, and fresh state messages. v0.3.2 includes coalesced startup messages and recovery from stalled MQTT output. Allow fresh samples and the expiry window; if needed reconnect through local Config. Do not delete all MQTT discovery data. |
| MQTT login rejected or saved login fails | Verify address and broker permissions. On v0.3.2 verify TLS trust/name and selected transport; wait 30 seconds after authentication rejection, then explicitly retry or replace the login. If the credential store is unsupported or damaged, follow the release's recovery guide. Inspect the Pi service journal with `journalctl --user -u pi-radar.service -n 30 --no-pager` if using systemd. |

For retired devices, disconnect the publisher first, then follow [Pi Radar's rollback guidance](https://github.com/jpekala/pi-radar/blob/v0.3.2/README.md#disable-or-roll-back) to remove only its exact retained discovery entry. If downgrading or retiring a saved-login installation, choose **Forget login** and confirm **No saved login**; if removal fails, revoke the old login at the broker before restarting.

## Remove

Remove the card from your dashboards, then uninstall the package in Marketplace. For a manual installation, remove its dashboard resource and the copied file. Refresh the browser. Sensor entities and the Pi Radar publisher are managed separately.

## License
[MIT](LICENSE)
