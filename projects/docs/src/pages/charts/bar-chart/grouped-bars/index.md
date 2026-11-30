Write a `<mira-bar>` per key, and the bars of each band stand side by side, in the order they're written. That's all it takes, with no setting on the chart and no list of series:

```html
<mira-bar dataKey="solar" fill="#d97706" />
<mira-bar dataKey="usage" fill="#3b82f6" />
```

Here the amber bars are what a home's solar panels made each month, in kWh, and the blue ones what the home used.

{{ NgDocActions.demo("BarGroupedDemo") }}
