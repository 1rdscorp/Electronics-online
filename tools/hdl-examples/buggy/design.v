// Decade counter for one digit of a clock display.
// It should count 0, 1, 2 ... 9, 0, 1 ... but it has a bug:
// run the testbench and find it in the waveform.
module decade (
  input  wire       clk,
  input  wire       rst,
  output reg  [3:0] digit
);
  always @(posedge clk) begin
    if (rst)
      digit <= 4'd0;
    else if (digit == 4'd10)  // last digit: start again
      digit <= 4'd0;
    else
      digit <= digit + 4'd1;
  end
endmodule
