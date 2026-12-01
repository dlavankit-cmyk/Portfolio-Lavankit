# Portfolio analytics

Google Tag Manager container `GTM-M4TQCQPJ` loads on every document. The app
pushes `portfolio_page_view` for Home and both case-study routes, including
back/forward navigation. Repeated React effects do not duplicate these events.
Each event supplies `page_location` (including the hash route), `page_path`,
and `page_title`.

In the Tag Manager container, configure a Google tag with your GA4 measurement
ID. Create a Custom Event trigger for `portfolio_page_view`, and a GA4 Event tag
with event name `page_view`. Map the three supplied fields with Data Layer
Variables. Disable automatic page-view sending in the Google tag if using this
explicit page-view trigger, to avoid counting the initial page twice. Publish
the container and verify events in Tag Assistant and GA4 Realtime.

A GTM container ID is not a GA4 measurement ID. Adding the container to this
repository does not create or publish its Google Analytics tags.
