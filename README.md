# Pi Radar Card

See which side detected motion at a glance. This Home Assistant dashboard card pairs with [Pi Radar](https://github.com/jpekala/pi-radar), a local Raspberry Pi radar dashboard. Use one motion binary sensor for the front or add a second for the rear.

![Simulated Pi Radar Card showing a clear front and motion behind the sensor](docs/preview.png)

*Simulated preview with synthetic sensor states.*

## What you need

Choose existing motion binary sensors in Home Assistant. The card reads their states locally and requires no broker credentials. Pi Radar's MQTT publisher is in development. The public Pi Radar v0.2.0 release does not include it. You can try the card with other motion binary sensors today.

<!-- ha-marketplace:exclude-start -->
## Install

[![Open Pi Radar Card in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=jpekala&repository=pi-radar-card&category=plugin)

In **Settings → Marketplace**, use **Add from link** with the repository URL and select the Dashboard category if prompted. Install the card and refresh the browser. If you manage dashboard resources in YAML, follow the resource instructions shown during installation.

For a manual install, download `pi-radar-card.js` from the release, copy it to `config/www/`, and register `/local/pi-radar-card.js` as a JavaScript module in dashboard resources. Reload the browser. Choose one installation method to avoid registering the module twice.
<!-- ha-marketplace:exclude-end -->

## Configure the card

1. Edit a dashboard, choose **Add card**, and search for **Pi Radar**.
2. Verify the Front motion selection. Choose the sensor that faces forward.
3. For a second module, select a different Rear motion entity. Leave Rear set to **None** for a single module.
4. Save the card. Check each side against the matching entity in Home Assistant.

Example YAML using sample entity IDs. Replace them with your own and omit `rear` for one sensor.

```yaml
type: custom:pi-radar-card
front: binary_sensor.example_front_motion
rear: binary_sensor.example_rear_motion
```

**Motion** means the entity is on. **Clear** means it is off. A dashed gray **Unavailable** wedge indicates an unknown, missing, or unavailable entity. Each wedge updates independently. The rings are decorative. The wedges show module direction and leave the side blind areas visible. The card does not report exact positions, occupancy, or headcount.

## Remove

Remove the card from your dashboards, then uninstall the package in Marketplace. For a manual installation, remove its dashboard resource and the copied file. Refresh the browser. Sensor entities are managed separately.

## License

[MIT](LICENSE)
