# The wind tunnel

It lives in the Red Bull section of the home page.

## What it is

A small wind tunnel that runs in the browser. The car is the same one that was already on the site. The air is a real simulation, not an animation: nobody drew where the smoke goes.

## How it works, in plain words

1. **The tunnel is cut into about 720,000 small cubes** (about 170,000 on a phone).
2. **Each cube remembers how much air is moving in 19 directions.** Several times per frame, the air in every cube moves on by one, bounces off anything solid, and settles a little. This method is called *lattice Boltzmann*.
3. **The car is turned into cubes too**, so the air knows where it cannot go. Turn the car and those cubes change, so the air has to find a new way round.
4. **Smoke lines are carried along by that air.** Red means the air has been slowed down, cream means it is moving freely, blue means it is rushing.
5. **"Show the pressure"** paints the car with the pressure next to its skin: red and yellow where air pushes, blue where it pulls.

All of this runs on the graphics chip through **WebGPU**. The processor could not do 720,000 cubes several times per frame. The graphics chip can, because it does thousands of small sums at once.

## Limits

- It is a simplified simulation, on a coarse grid, with a frictionless floor. It shows the shape of the flow. It is not accurate enough to design a car with.
- There is no drag number on purpose. In testing, the digger's number moved by about 20% between runs, so printing one would have been misleading.
- "Dirty air" is the real name for the messy air behind a car.

## The car's paint

Navy, red and yellow, as a nod to Red Bull Racing. The name and the number 22 are Haris's own. The Red Bull bulls and lettering are left out on purpose: they are trademarks, and using them could look like an official link to the team.

## Where things are

- `src/three/models/cars.ts`: the car, its colours and its lettering
- `src/three/decal.ts`: paint that follows the curves of the bodywork
- `src/wind/flow.ts`: the air
- `src/wind/body.ts`: turns a 3D model into triangles to draw and cubes for the air
- `src/wind/shaders.ts`: how everything looks, and how the smoke is carried
- `src/wind/tunnel.ts`: the clock, the camera and the controls
- `src/components/WindTunnel.tsx`: the section on the page

## When it can't run

Browsers without WebGPU get the earlier scene, the car on its track. With reduced motion switched on, the tunnel shows a still picture that updates when something is changed. A slow device draws fewer pixels first, then runs the air more slowly.

## Not tested yet

A real phone, Safari and Firefox.
