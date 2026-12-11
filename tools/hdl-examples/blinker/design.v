// LED blinker: a clock divider that toggles an output
// every HALF clock cycles. On a 50 MHz board use
// HALF = 25_000_000 for one blink per second; the
// testbench uses a tiny value so the run stays short.
module blinker #(
  parameter HALF = 4
) (
  input  wire clk,
  input  wire rst,
  output reg  led
);
  reg [24:0] count;   // wide enough for 25 000 000

  always @(posedge clk) begin
    if (rst) begin
      count <= 0;
      led   <= 1'b0;
    end else if (count == HALF - 1) begin
      count <= 0;
      led   <= ~led;      // toggle the LED
    end else
      count <= count + 1;
  end
endmodule
